"""Hybrid cryptographic + fuzzy similarity + critical-field tamper scoring engine."""

from __future__ import annotations

import difflib
from collections import Counter
from typing import Any

from .extractor import extract_critical_fields
from .merkle import compute_shingle_hashes, compute_word_hashes, create_chunks, normalize_for_merkle, sha256_text, tokenize


def _eq_hash(a: str | None, b: str | None) -> bool:
    return bool(a and b and a.strip().lower() == b.strip().lower())


def _char_ngrams(text: str, n: int = 3) -> set[str]:
    if not text:
        return set()
    if len(text) < n:
        return {text}
    return {text[i : i + n] for i in range(len(text) - n + 1)}


def _jaccard(a: set[str], b: set[str]) -> float:
    if not a and not b:
        return 100.0
    if not a or not b:
        return 0.0
    return (len(a & b) / len(a | b)) * 100.0


def _token_f1(tokens_a: list[str], tokens_b: list[str]) -> float:
    if not tokens_a and not tokens_b:
        return 100.0
    if not tokens_a or not tokens_b:
        return 0.0
    ca = Counter(tokens_a)
    cb = Counter(tokens_b)
    overlap = sum((ca & cb).values())
    if overlap == 0:
        return 0.0
    precision = overlap / len(tokens_a)
    recall = overlap / len(tokens_b)
    return (2 * precision * recall / (precision + recall)) * 100.0


def _canonicalize_non_numeric_homoglyphs(val: str) -> str:
    """Normalize common single-char OCR confusions (0/o, 1/l/i, 5/s) for non-numeric text only."""
    table = str.maketrans({"0": "o", "1": "l", "5": "s"})
    return val.lower().translate(table)


def _compare_critical_fields(reg_fields: dict[str, Any], up_fields: dict[str, Any]) -> tuple[bool, list[str]]:
    """
    Detect tampering in high-signal fields (IDs, dates, numbers, emails, labelled values).
    Returns (critical_mismatch, mismatched_descriptions).
    """
    mismatches: list[str] = []

    reg_named = reg_fields.get("named_fields") or {}
    up_named = up_fields.get("named_fields") or {}
    for key, reg_val in reg_named.items():
        if key not in up_named:
            continue
        up_val = up_named[key]
        if reg_val == up_val:
            continue
        # Allow minor OCR homoglyphs only on non-numeric descriptive fields (not id_number/date/amount/name)
        if key in ("institution", "degree"):
            if _canonicalize_non_numeric_homoglyphs(reg_val) == _canonicalize_non_numeric_homoglyphs(up_val):
                continue
            ratio = difflib.SequenceMatcher(None, reg_val, up_val).ratio()
            if ratio >= 0.88:
                continue
        mismatches.append(f"{key}: expected '{reg_val}', got '{up_val}'")

    # Check numeric tokens, codes, dates, and emails present in the registered doc
    for group in ("codes", "dates", "emails"):
        reg_set = set(reg_fields.get(group) or [])
        up_set = set(up_fields.get(group) or [])
        if reg_set and reg_set != up_set:
            missing = sorted(reg_set - up_set)
            added = sorted(up_set - reg_set)
            if missing or added:
                mismatches.append(f"{group}: missing={missing[:3]} added={added[:3]}")

    # Check multi-digit numbers (ignore single-digit formatting artifacts if exact set matches)
    reg_nums = {n for n in (reg_fields.get("numbers") or []) if len(n) >= 2}
    up_nums = {n for n in (up_fields.get("numbers") or []) if len(n) >= 2}
    if reg_nums and reg_nums != up_nums:
        missing_n = sorted(reg_nums - up_nums)
        added_n = sorted(up_nums - reg_nums)
        if missing_n or added_n:
            mismatches.append(f"numbers: missing={missing_n[:4]} added={added_n[:4]}")

    return (len(mismatches) > 0), mismatches


def _compute_word_diffs(reg_tokens: list[str], up_tokens: list[str], limit: int = 10) -> list[dict[str, str]]:
    matcher = difflib.SequenceMatcher(None, reg_tokens, up_tokens)
    diffs: list[dict[str, str]] = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag == "equal":
            continue
        diffs.append(
            {
                "type": tag,
                "expected": " ".join(reg_tokens[i1:i2]),
                "actual": " ".join(up_tokens[j1:j2]),
            }
        )
        if len(diffs) >= limit:
            break
    return diffs


def _extract_hash_list(raw_hashes: Any, fallback_tokens: list[str] | None = None) -> list[str]:
    if isinstance(raw_hashes, list) and raw_hashes:
        out: list[str] = []
        for item in raw_hashes:
            if isinstance(item, dict) and item.get("h"):
                out.append(str(item["h"]).strip().lower())
            elif isinstance(item, str) and item.strip():
                out.append(item.strip().lower())
        if out:
            return out
    if fallback_tokens:
        return [sha256_text(t) for t in fallback_tokens]
    return []


def _score_word_hashes(reg_hashes: list[str], up_hashes: list[str]) -> dict[str, Any]:
    """Compare per-word SHA-256 digests using both multiset overlap (F1) and ordered sequence ratio."""
    expected_n = len(reg_hashes)
    uploaded_n = len(up_hashes)
    if expected_n == 0 and uploaded_n == 0:
        return {
            "word_hash_match_percent": 100.0,
            "word_hash_sequence_percent": 100.0,
            "matched_word_count": 0,
            "expected_word_count": 0,
            "uploaded_word_count": 0,
            "missing_word_count": 0,
            "added_word_count": 0,
        }
    if expected_n == 0 or uploaded_n == 0:
        return {
            "word_hash_match_percent": 0.0,
            "word_hash_sequence_percent": 0.0,
            "matched_word_count": 0,
            "expected_word_count": expected_n,
            "uploaded_word_count": uploaded_n,
            "missing_word_count": expected_n,
            "added_word_count": uploaded_n,
        }

    c_reg = Counter(reg_hashes)
    c_up = Counter(up_hashes)
    matched_n = sum((c_reg & c_up).values())
    precision = matched_n / uploaded_n
    recall = matched_n / expected_n
    f1 = (2 * precision * recall / (precision + recall) * 100.0) if (precision + recall) > 0 else 0.0
    seq_ratio = difflib.SequenceMatcher(None, reg_hashes, up_hashes, autojunk=False).ratio() * 100.0
    return {
        "word_hash_match_percent": round(f1, 2),
        "word_hash_sequence_percent": round(seq_ratio, 2),
        "matched_word_count": matched_n,
        "expected_word_count": expected_n,
        "uploaded_word_count": uploaded_n,
        "missing_word_count": max(0, expected_n - matched_n),
        "added_word_count": max(0, uploaded_n - matched_n),
    }


def _hydrate_registered(registered: dict[str, Any]) -> dict[str, Any]:
    """Ensure normalized_text, chunk_hashes, shingle_hashes, word_hashes, and critical_fields exist."""
    norm = registered.get("normalized_text") or ""
    if not norm:
        # Fallback: construct text from extracted_data if legacy row lacks normalized_text
        ed = registered.get("extracted_data") or {}
        if isinstance(ed, dict) and ed:
            norm = normalize_for_merkle(" ".join(str(v) for v in ed.values() if v))

    tokens = tokenize(norm)
    chunk_hashes = registered.get("chunk_hashes") or []
    if not chunk_hashes and tokens:
        chunks = create_chunks(tokens, 100)
        chunk_hashes = [{"index": i, "hash": sha256_text(ch)} for i, ch in enumerate(chunks)]

    shingle_k = 2 if len(tokens) < 10 else 3
    shingle_hashes = registered.get("shingle_hashes") or compute_shingle_hashes(tokens, k=shingle_k)
    word_hashes = registered.get("word_hashes") or compute_word_hashes(tokens)

    crit = registered.get("critical_fields")
    if not crit or not isinstance(crit, dict) or not any(crit.values()):
        crit = extract_critical_fields(norm)

    return {
        **registered,
        "normalized_text": norm,
        "tokens": tokens,
        "chunk_hashes": chunk_hashes,
        "shingle_hashes": shingle_hashes,
        "word_hashes": word_hashes,
        "critical_fields": crit,
    }


def score_document(
    uploaded: dict[str, Any],
    registered: dict[str, Any],
    onchain_status: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Compute hybrid cryptographic + OCR-resilient similarity + critical-field verification score (0-100).
    """
    reg = _hydrate_registered(registered)

    up_norm = uploaded.get("normalized_text") or ""
    reg_norm = reg.get("normalized_text") or ""
    up_tokens = tokenize(up_norm)
    reg_tokens = reg.get("tokens") or tokenize(reg_norm)

    file_hash_match = _eq_hash(uploaded.get("file_hash"), reg.get("file_hash"))
    content_hash_match = _eq_hash(uploaded.get("content_hash"), reg.get("content_hash"))
    merkle_root_match = _eq_hash(uploaded.get("merkle_root"), reg.get("merkle_root"))

    # Chunk & sliding shingle overlap
    up_chunk_set = {c["hash"] for c in (uploaded.get("chunk_hashes") or []) if isinstance(c, dict) and c.get("hash")}
    reg_chunk_set = {c["hash"] for c in (reg.get("chunk_hashes") or []) if isinstance(c, dict) and c.get("hash")}
    fixed_chunk_overlap = (len(up_chunk_set & reg_chunk_set) / len(reg_chunk_set) * 100.0) if reg_chunk_set else 0.0

    up_shingles = set(uploaded.get("shingle_hashes") or [])
    reg_shingles = set(reg.get("shingle_hashes") or [])
    shingle_jaccard = _jaccard(up_shingles, reg_shingles) if (up_shingles or reg_shingles) else 0.0

    if len(reg_chunk_set) > 1:
        # Use max(fixed_chunk_overlap, shingle_jaccard) so a 1-word OCR shift doesn't
        # artificially zero out 40% of the chunk score when shingles overlap strongly.
        chunk_score = round(max(fixed_chunk_overlap, shingle_jaccard), 2)
    else:
        chunk_score = round(shingle_jaccard, 2)

    # Text similarity signals (autojunk=False prevents SequenceMatcher from returning 0.0
    # on longer documents with common repeated tokens/characters)
    char_similarity = (
        round(difflib.SequenceMatcher(None, reg_norm, up_norm, autojunk=False).ratio() * 100.0, 2)
        if (reg_norm or up_norm)
        else 0.0
    )
    ngram_similarity = round(_jaccard(_char_ngrams(reg_norm, 3), _char_ngrams(up_norm, 3)), 2)
    token_f1 = round(_token_f1(up_tokens, reg_tokens), 2)
    text_score = round(0.40 * char_similarity + 0.35 * ngram_similarity + 0.25 * token_f1, 2)

    # Word-level SHA-256 hash comparison (multiset F1 + ordered sequence match)
    reg_word_hashes = _extract_hash_list(reg.get("word_hashes"), reg_tokens)
    up_word_hashes = _extract_hash_list(uploaded.get("word_hashes"), up_tokens)
    word_hash_stats = _score_word_hashes(reg_word_hashes, up_word_hashes)
    word_hash_match_percent = word_hash_stats["word_hash_match_percent"]

    # Critical field tamper guard
    up_crit = uploaded.get("critical_fields") or extract_critical_fields(uploaded.get("raw_text") or up_norm)
    reg_crit = reg.get("critical_fields") or {}
    critical_mismatch, mismatched_fields = _compare_critical_fields(reg_crit, up_crit)

    word_diffs = _compute_word_diffs(reg_tokens, up_tokens)

    # Verdict & overall score
    revoked = bool(onchain_status and onchain_status.get("revoked"))
    if revoked:
        overall_score = 0.0
        verdict = "revoked"
        match_tier = "REVOKED"
        reason = onchain_status.get("revoke_reason") or "Revoked by issuer on-chain"
        explanation = f"This document was revoked on-chain ({reason})."
    elif file_hash_match and content_hash_match:
        overall_score = 100.0
        verdict = "authentic"
        match_tier = "EXACT_CRYPTOGRAPHIC_MATCH"
        explanation = "File hash, normalized content hash, and Merkle root match 100%."
    elif content_hash_match or merkle_root_match:
        overall_score = 99.0
        verdict = "authentic"
        match_tier = "SAFE_RE_EXPORT"
        explanation = (
            "Normalized content hash and Merkle root match 100%. "
            "Raw file bytes differ (safe re-export, compression, or format conversion)."
        )
    else:
        # Combine text similarity, word-hash match %, and chunk/shingle overlap
        weighted_score = (
            round(0.60 * text_score + 0.40 * word_hash_match_percent, 2)
            if len(reg_tokens) < 10
            else round(0.50 * text_score + 0.30 * word_hash_match_percent + 0.20 * chunk_score, 2)
        )
        if critical_mismatch:
            overall_score = min(weighted_score, 55.0)
            verdict = "tampered"
            match_tier = "CRITICAL_FIELD_MISMATCH"
            explanation = (
                f"Critical fields differ from the registered document ({'; '.join(mismatched_fields[:3])}). "
                f"Text similarity was {text_score}%, but score is capped due to critical-field mismatch."
            )
        elif weighted_score >= 88.0:
            overall_score = weighted_score
            verdict = "valid"
            match_tier = "HIGH_CONFIDENCE_OCR_MATCH"
            explanation = (
                f"High-confidence match ({overall_score}%): minor OCR/formatting variance detected "
                f"with all critical fields intact."
            )
        elif weighted_score >= 65.0:
            overall_score = weighted_score
            verdict = "suspicious"
            match_tier = "PARTIAL_MATCH_REVIEW_REQUIRED"
            explanation = (
                f"Partial content match ({overall_score}%). Manual review recommended due to notable text differences."
            )
        else:
            overall_score = weighted_score
            verdict = "tampered"
            match_tier = "CONTENT_MISMATCH"
            explanation = (
                f"Low similarity ({overall_score}%) against registered document; content has been altered or mismatched."
            )

    return {
        "overall_score": round(overall_score, 2),
        "verdict": verdict,
        "match_tier": match_tier,
        "explanation": explanation,
        "file_hash_match": file_hash_match,
        "content_hash_match": content_hash_match,
        "merkle_root_match": merkle_root_match,
        "critical_fields_match": not critical_mismatch,
        "mismatched_fields": mismatched_fields,
        "word_diffs": word_diffs,
        "score_breakdown": {
            "overall_score": round(overall_score, 2),
            "text_score": text_score,
            "chunk_score": chunk_score,
            "shingle_jaccard": round(shingle_jaccard, 2),
            "fixed_chunk_overlap": round(fixed_chunk_overlap, 2),
            "char_similarity": char_similarity,
            "ngram_similarity": ngram_similarity,
            "token_f1": token_f1,
            **word_hash_stats,
            "file_hash_match": file_hash_match,
            "content_hash_match": content_hash_match,
            "merkle_root_match": merkle_root_match,
            "critical_fields_match": not critical_mismatch,
            "mismatched_fields": mismatched_fields,
            "match_tier": match_tier,
        },
    }


def find_best_candidate(
    uploaded: dict[str, Any],
    candidates: list[dict[str, Any]],
    tracking_id: str | None = None,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """Find the best matching registered document by tracking ID, exact hashes, or similarity score."""
    if not candidates:
        return None, None

    if tracking_id:
        tid = tracking_id.strip().lower()
        for c in candidates:
            if (c.get("tracking_id") or "").strip().lower() == tid:
                return c, score_document(uploaded, c)

    # Exact hash priority
    for c in candidates:
        if (
            _eq_hash(uploaded.get("merkle_root"), c.get("merkle_root"))
            or _eq_hash(uploaded.get("content_hash"), c.get("content_hash"))
            or _eq_hash(uploaded.get("file_hash"), c.get("file_hash"))
        ):
            return c, score_document(uploaded, c)

    # Fuzzy similarity fallback across candidates with text
    best_cand: dict[str, Any] | None = None
    best_score: dict[str, Any] | None = None
    best_text_score = -1.0

    for c in candidates:
        hydrated = _hydrate_registered(c)
        if not hydrated.get("normalized_text"):
            continue
        sc = score_document(uploaded, hydrated)
        t_score = sc["score_breakdown"]["text_score"]
        if t_score > best_text_score:
            best_text_score = t_score
            best_cand = c
            best_score = sc

    if best_cand is not None and best_text_score >= 40.0:
        return best_cand, best_score

    return None, None
