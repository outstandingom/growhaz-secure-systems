"""Unit tests for V2 Python worker: Merkle proofs, V2 ABI parity, KMS envelope, and issue/verify separation."""

from __future__ import annotations

import hashlib
import os
import unittest
from pathlib import Path
from unittest.mock import patch

from backend.doc_engine.chain import (
    GROWHAZ_TRUST_V2_ABI,
    canonical_doc_id,
    canonical_org_id,
    unwrap_private_key,
    wrap_private_key,
)
from backend.doc_engine.merkle import (
    build_merkle_tree,
    get_merkle_proof,
    verify_merkle_proof_local,
)
from backend.doc_engine import worker


class TestV2DocEngine(unittest.TestCase):
    def test_domain_separated_merkle_proof_matches_sol_v2(self) -> None:
        raw_text = " ".join(f"token{i}" for i in range(450))
        tree = build_merkle_tree(raw_text, file_bytes=b"sample-pdf-bytes", chunk_size=100)
        self.assertGreaterEqual(tree["total_chunks"], 4)
        expected_leaf0 = "0x" + hashlib.sha256(
            b"\x00" + " ".join(f"token{i}" for i in range(100)).encode("utf-8")
        ).hexdigest()
        self.assertEqual(tree["leaves"][0], expected_leaf0)

        for idx, leaf in enumerate(tree["leaves"]):
            proof = get_merkle_proof(tree, idx)
            self.assertTrue(
                verify_merkle_proof_local(leaf, proof, idx, tree["merkle_root"]),
                f"Proof failed for leaf {idx}",
            )

        # Wrong leaf must fail
        self.assertFalse(
            verify_merkle_proof_local("0x" + ("00" * 32), get_merkle_proof(tree, 0), 0, tree["merkle_root"])
        )

    def test_v2_abi_matches_solidity_interface(self) -> None:
        fn_names = {entry["name"] for entry in GROWHAZ_TRUST_V2_ABI}
        expected = {
            "PLATFORM_ORG_ID",
            "domainSeparator",
            "nonces",
            "getOrganization",
            "registerOrganization",
            "getIssuerKey",
            "registerIssuerKey",
            "registerIssuerKeyBySig",
            "anchorDocument",
            "getDocument",
            "verifyMerkleProof",
            "verifyHistoricalMerkleProof",
        }
        self.assertTrue(expected.issubset(fn_names))
        sol_path = Path(__file__).resolve().parents[2] / "contracts" / "GrowhazTrustRegistry.sol"
        sol_text = sol_path.read_text(encoding="utf-8")
        for fn in expected:
            self.assertIn(fn, sol_text)

    def test_aes_gcm_key_wrap_unwrap_and_aad_binding(self) -> None:
        kms = "test-kms-secret-0123456789abcdef0123456789abcdef"
        aad = "growhaz:issuer-key:v2:org-1:user-1:label-1"
        secret = "0x" + ("ab" * 32)
        wrapped = wrap_private_key(secret, aad, kms_secret=kms)
        self.assertEqual(unwrap_private_key(wrapped, aad, kms_secret=kms), secret)
        with self.assertRaises(Exception):
            unwrap_private_key(wrapped, "wrong-aad", kms_secret=kms)

    def test_canonical_ids_deterministic(self) -> None:
        doc_a = canonical_doc_id("GHZ-20261214-ABCD1234")
        doc_b = canonical_doc_id("GHZ-20261214-ABCD1234")
        self.assertEqual(doc_a, doc_b)
        self.assertTrue(doc_a.startswith("0x") and len(doc_a) == 66)
        self.assertNotEqual(canonical_org_id("org-a"), canonical_org_id("org-b"))

    def test_issue_never_sets_authentic_or_score_100(self) -> None:
        class FakeDb:
            def __init__(self) -> None:
                self.inserted: list[tuple[str, dict]] = []

            def insert(self, table: str, payload):
                self.inserted.append((table, payload))
                if table == "verified_documents":
                    return [{"id": "doc-uuid-1"}]
                return []

        db = FakeDb()
        job = {
            "id": "job-1",
            "user_id": "user-1",
            "org_id": "org-1",
            "file_name": "degree.pdf",
            "storage_path": "user-1/degree.pdf",
            "coins_charged": 99,
            "tracking_id": "GHZ-TEST-0001",
        }
        fake_chain = {
            "onchain_status": "anchored",
            "tx_hash": "0x" + ("11" * 32),
            "block_hash": "0x" + ("22" * 32),
            "block_number": 12345,
            "explorer_url": "https://arbiscan.io/tx/0x11",
            "network": "arbitrumOne",
            "contract_address": "0x" + ("33" * 20),
            "relayer_address": "0x" + ("44" * 20),
            "key_id_label": "org-1:user-1:r14:v1:abcd1234",
            "signer_address": "0x" + ("55" * 20),
            "ecdsa_signature": "0xsig",
        }
        with patch.object(worker, "extract_text", return_value={"raw_text": "University Bachelor Degree 2026 ABC123", "method": "pdf", "ocr_used": False}), \
             patch.object(worker, "_pin_to_pinata", return_value={"cid": "", "url": ""}), \
             patch.object(worker, "anchor_document", return_value=fake_chain):
            out = worker._process_issue(db, job, b"%PDF-1.4 fake bytes")

        doc_ins = next(p for t, p in db.inserted if t == "verified_documents")
        self.assertEqual(doc_ins["status"], "anchored")
        self.assertEqual(doc_ins["document_state"], "blockchain_anchored")
        self.assertIsNone(doc_ins["verification_score"])
        self.assertNotEqual(doc_ins["ai_validation"]["status"], "authentic")
        self.assertEqual(out["result"]["validation"]["status"], "anchored")
        self.assertIsNone(out["result"]["verification_score"])
        self.assertNotEqual(out["result"]["match_tier"], "EXACT_CRYPTOGRAPHIC_MATCH")

    def test_verify_enforces_live_chain_revoked_and_inconclusive(self) -> None:
        raw = "University Bachelor Degree 2026 ABC123"
        tree = build_merkle_tree(raw, file_bytes=b"same-bytes")
        matched_row = {
            "id": "doc-uuid-2",
            "user_id": "user-2",
            "document_name": "degree.pdf",
            "document_type": "Certificate",
            "tracking_id": "GHZ-TEST-0002",
            "file_hash": tree["file_hash"],
            "content_hash": tree["content_hash"],
            "merkle_root": tree["merkle_root"],
            "normalized_text": tree["normalized_text"],
            "status": "anchored",
            "document_state": "blockchain_anchored",
        }

        class FakeDb:
            def select(self, table: str, params: dict):
                if table == "verified_documents":
                    return [matched_row]
                return []

            def insert(self, table: str, payload):
                return []

        job = {
            "id": "job-2",
            "user_id": "user-2",
            "file_name": "degree.pdf",
            "tracking_id": "GHZ-TEST-0002",
        }
        with patch.object(worker, "extract_text", return_value={"raw_text": raw, "method": "pdf", "ocr_used": False}):
            with patch.object(worker, "verify_onchain", return_value={"exists": True, "reachable": True, "onchain_status": "REVOKED", "revoked": True, "superseded": False, "org_active": True, "issuer_key_active": True}):
                res_rev = worker._process_verify(FakeDb(), job, b"same-bytes")
                self.assertEqual(res_rev["result"]["validation"]["status"], "revoked")

            with patch.object(worker, "verify_onchain", return_value={"exists": False, "reachable": False, "onchain_status": "rpc_unreachable", "revoked": False, "superseded": False}):
                res_inc = worker._process_verify(FakeDb(), job, b"same-bytes")
                self.assertEqual(res_inc["result"]["validation"]["status"], "inconclusive")

    def test_run_job_idempotency_skips_completed(self) -> None:
        with patch.dict(os.environ, {"SUPABASE_URL": "https://example.supabase.co", "SUPABASE_SERVICE_ROLE_KEY": "test"}):
            with patch.object(worker, "SupabaseRest") as MockDb:
                inst = MockDb.return_value
                inst.select.return_value = [{"id": "job-done", "status": "complete", "result": {"ok": True}}]
                worker.run_job("job-done")
                inst.update.assert_not_called()
                inst.download_storage.assert_not_called()


if __name__ == "__main__":
    unittest.main()
