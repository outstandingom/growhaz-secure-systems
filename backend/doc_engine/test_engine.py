"""Unit tests for server-side extraction, Merkle generation, similarity scoring, and tamper guards."""

from __future__ import annotations

import unittest

from backend.doc_engine.extractor import extract_critical_fields, extract_text
from backend.doc_engine.merkle import build_merkle_tree
from backend.doc_engine.scorer import find_best_candidate, score_document


def _make_record(text: str, file_bytes: bytes | None = None) -> dict:
    raw_bytes = file_bytes if file_bytes is not None else text.encode("utf-8")
    m = build_merkle_tree(text, file_bytes=raw_bytes)
    crit = extract_critical_fields(text)
    return {
        "id": "doc-1",
        "tracking_id": "DOC-TEST0001",
        "raw_text": text,
        "file_hash": m["file_hash"],
        "content_hash": m["content_hash"],
        "merkle_root": m["merkle_root"],
        "normalized_text": m["normalized_text"],
        "chunk_hashes": m["chunk_hashes"],
        "shingle_hashes": m["shingle_hashes"],
        "critical_fields": crit,
    }


class DocumentEngineTests(unittest.TestCase):
    def test_1_exact_digital_match(self) -> None:
        text = "i am om uikey studing at sistec"
        reg = _make_record(text)
        up = _make_record(text)
        res = score_document(up, reg)

        self.assertTrue(res["merkle_root_match"])
        self.assertTrue(res["content_hash_match"])
        self.assertTrue(res["file_hash_match"])
        self.assertEqual(res["overall_score"], 100.0)
        self.assertEqual(res["verdict"], "authentic")
        self.assertEqual(res["match_tier"], "EXACT_CRYPTOGRAPHIC_MATCH")

    def test_2_safe_re_export_different_bytes_same_text(self) -> None:
        txt_bytes = b"i am om uikey studing at sistec"
        csv_bytes = b'"i am om uikey","studing at sistec"\n'
        ext_txt = extract_text(txt_bytes, "doc.txt")
        ext_csv = extract_text(csv_bytes, "doc.csv")

        reg = _make_record(ext_txt["raw_text"], file_bytes=txt_bytes)
        up = _make_record(ext_csv["raw_text"], file_bytes=csv_bytes)
        res = score_document(up, reg)

        self.assertFalse(res["file_hash_match"])
        self.assertTrue(res["content_hash_match"])
        self.assertTrue(res["merkle_root_match"])
        self.assertEqual(res["overall_score"], 99.0)
        self.assertEqual(res["verdict"], "authentic")
        self.assertEqual(res["match_tier"], "SAFE_RE_EXPORT")

    def test_3_ocr_minor_typo_scores_high(self) -> None:
        reg_text = "i am om uikey studing at sistec"
        up_text = "i am om uikey studying at sistec"
        reg = _make_record(reg_text, file_bytes=b"orig-pdf")
        up = _make_record(up_text, file_bytes=b"ocr-png")
        res = score_document(up, reg)

        self.assertFalse(res["merkle_root_match"])
        self.assertTrue(res["critical_fields_match"])
        self.assertGreaterEqual(res["overall_score"], 88.0)
        self.assertEqual(res["verdict"], "valid")
        self.assertEqual(res["match_tier"], "HIGH_CONFIDENCE_OCR_MATCH")
        self.assertTrue(any(d["expected"] == "studing" and d["actual"] == "studying" for d in res["word_diffs"]))

    def test_4_critical_field_tampering_caught_and_capped(self) -> None:
        reg_text = (
            "Name: Om Uikey\n"
            "Roll No: 0187CS221001\n"
            "Institution: SISTEC Bhopal\n"
            "Issue Date: 2026-05-15\n"
            "This certificate confirms active enrollment in Computer Science."
        )
        tampered_roll = reg_text.replace("0187CS221001", "0187CS221099")
        tampered_date = reg_text.replace("2026-05-15", "2025-05-15")
        tampered_name = reg_text.replace("Om Uikey", "Rahul Sharma")

        reg = _make_record(reg_text, file_bytes=b"reg")
        for variant in (tampered_roll, tampered_date, tampered_name):
            up = _make_record(variant, file_bytes=b"tampered")
            res = score_document(up, reg)
            self.assertFalse(res["critical_fields_match"])
            self.assertLessEqual(res["overall_score"], 55.0)
            self.assertEqual(res["verdict"], "tampered")
            self.assertEqual(res["match_tier"], "CRITICAL_FIELD_MISMATCH")

    def test_5_multi_chunk_shift_resilience_with_shingles(self) -> None:
        words = [f"word{i}" for i in range(250)]
        reg_text = " ".join(words)
        # Insert 1 extra OCR token right at the start, shifting every 100-token boundary
        up_text = "extra " + reg_text

        reg = _make_record(reg_text, file_bytes=b"a")
        up = _make_record(up_text, file_bytes=b"b")
        res = score_document(up, reg)

        self.assertGreater(reg["chunk_hashes"] and len(reg["chunk_hashes"]), 2)
        self.assertEqual(res["score_breakdown"]["fixed_chunk_overlap"], 0.0)
        self.assertGreater(res["score_breakdown"]["shingle_jaccard"], 95.0)
        self.assertGreaterEqual(res["overall_score"], 88.0)
        self.assertEqual(res["verdict"], "valid")

    def test_6_revoked_onchain_document(self) -> None:
        text = "i am om uikey studing at sistec"
        reg = _make_record(text)
        up = _make_record(text)
        res = score_document(up, reg, onchain_status={"exists": True, "revoked": True, "revoke_reason": "Superseded"})

        self.assertEqual(res["overall_score"], 0.0)
        self.assertEqual(res["verdict"], "revoked")
        self.assertEqual(res["match_tier"], "REVOKED")

    def test_7_csv_and_txt_deterministic_candidate_lookup(self) -> None:
        txt_bytes = b"Name: Om Uikey\nCollege: SISTEC\nStatus: Active"
        csv_bytes = b"Name:,Om Uikey\nCollege:,SISTEC\nStatus:,Active\n"
        ext_txt = extract_text(txt_bytes, "student.txt")
        ext_csv = extract_text(csv_bytes, "student.csv")

        reg = _make_record(ext_txt["raw_text"], file_bytes=txt_bytes)
        up = _make_record(ext_csv["raw_text"], file_bytes=csv_bytes)

        matched, scored = find_best_candidate(up, [reg])
        self.assertIsNotNone(matched)
        self.assertIsNotNone(scored)
        self.assertEqual(scored["verdict"], "authentic")
        self.assertTrue(scored["merkle_root_match"])


if __name__ == "__main__":
    unittest.main()
