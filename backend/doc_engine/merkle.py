"""Deterministic normalization, domain-separated SHA-256 Merkle tree, proofs, and shingles."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from typing import Any


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _leaf_digest_bytes(chunk_bytes: bytes) -> bytes:
    """Domain-separated leaf digest matching GrowhazTrustRegistry.sol and TS merkle.ts: sha256(0x00 || chunk)."""
    return hashlib.sha256(b"\x00" + chunk_bytes).digest()


def _parent_digest_bytes(left: bytes, right: bytes) -> bytes:
    """Domain-separated internal node digest matching computeMerkleRoot(): sha256(0x01 || left || right)."""
    return hashlib.sha256(b"\x01" + left + right).digest()


def _normalize_hex32(value: str) -> bytes:
    clean = value.strip().lower()
    if clean.startswith("0x"):
        clean = clean[2:]
    raw = bytes.fromhex(clean)
    if len(raw) != 32:
        raise ValueError(f"Expected 32-byte hex digest, got {len(raw)} bytes")
    return raw


def normalize_for_merkle(text: str) -> str:
    """
    Universal normalization matching frontend normalizeForMerkle() in documentExtractor.ts:
    - Unicode NFC
    - Lowercase
    - Keep Devanagari (\u0900-\u097F), ASCII alphanumeric/underscore, and whitespace
    - Collapse whitespace to single spaces
    """
    if not text:
        return ""
    nfc = unicodedata.normalize("NFC", text).lower()
    cleaned = re.sub(r"[^\u0900-\u097FA-Za-z0-9_\s]", " ", nfc)
    return re.sub(r"\s+", " ", cleaned).strip()


def tokenize(normalized_text: str) -> list[str]:
    if not normalized_text:
        return []
    return [tok for tok in normalized_text.split(" ") if tok]


def create_chunks(tokens: list[str], chunk_size: int = 100) -> list[str]:
    return [
        " ".join(tokens[i : i + chunk_size])
        for i in range(0, len(tokens), chunk_size)
    ]


def compute_word_hashes(tokens: list[str]) -> list[dict[str, Any]]:
    """Compute ordered per-word SHA-256 digests so word-level match % and tamper diffs are verifiable."""
    return [{"i": idx, "h": sha256_text(tok)} for idx, tok in enumerate(tokens)]


def compute_shingle_hashes(tokens: list[str], k: int = 3) -> list[str]:
    """Sliding k-word shingle hashes so single-word OCR insertions don't break all chunk matches."""
    if not tokens:
        return []
    if len(tokens) < k:
        return [sha256_text(" ".join(tokens))]
    seen: set[str] = set()
    hashes: list[str] = []
    for i in range(len(tokens) - k + 1):
        h = sha256_text(" ".join(tokens[i : i + k]))
        if h not in seen:
            seen.add(h)
            hashes.append(h)
    return hashes


def build_merkle_tree(
    raw_text: str,
    file_bytes: bytes | None = None,
    chunk_size: int = 100,
) -> dict[str, Any]:
    """Run deterministic normalization, chunking, and domain-separated SHA-256 Merkle root + levels."""
    normalized = normalize_for_merkle(raw_text)
    tokens = tokenize(normalized)
    chunks = create_chunks(tokens, chunk_size=chunk_size)

    leaf_bytes_list = [_leaf_digest_bytes(ch.encode("utf-8")) for ch in chunks]
    leaves_hex = ["0x" + lb.hex() for lb in leaf_bytes_list]
    chunk_hashes = [{"index": idx, "hash": lb.hex()} for idx, lb in enumerate(leaf_bytes_list)]

    root = ""
    levels_hex: list[list[str]] = []
    if leaf_bytes_list:
        current = list(leaf_bytes_list)
        levels_hex.append(["0x" + b.hex() for b in current])
        while len(current) > 1:
            next_level: list[bytes] = []
            for i in range(0, len(current), 2):
                left = current[i]
                right = current[i + 1] if i + 1 < len(current) else left
                next_level.append(_parent_digest_bytes(left, right))
            levels_hex.append(["0x" + b.hex() for b in next_level])
            current = next_level
        root = current[0].hex()

    shingle_k = 2 if len(tokens) < 10 else 3
    shingle_hashes = compute_shingle_hashes(tokens, k=shingle_k)
    word_hashes = compute_word_hashes(tokens)

    return {
        "file_hash": sha256_bytes(file_bytes) if file_bytes is not None else "",
        "normalized_text": normalized,
        "content_hash": sha256_text(normalized) if normalized else "",
        "merkle_root": root,
        "leaves": leaves_hex,
        "levels": levels_hex,
        "chunk_hashes": chunk_hashes,
        "shingle_hashes": shingle_hashes,
        "word_hashes": word_hashes,
        "word_count": len(tokens),
        "total_tokens": len(tokens),
        "total_chunks": len(chunks),
    }


def get_merkle_proof(tree: dict[str, Any], leaf_index: int) -> list[str]:
    """Return bottom-up sibling 0x-hex hashes matching GrowhazTrustRegistry.sol verifyMerkleProof()."""
    levels: list[list[str]] = tree.get("levels") or []
    if not levels or leaf_index < 0 or leaf_index >= len(levels[0]):
        return []
    proof: list[str] = []
    idx = leaf_index
    for level in levels[:-1]:
        sibling_idx = idx - 1 if (idx % 2 == 1) else idx + 1
        sibling = level[sibling_idx] if sibling_idx < len(level) else level[idx]
        proof.append(sibling)
        idx //= 2
    return proof


def verify_merkle_proof_local(
    leaf_hex: str,
    proof: list[str],
    leaf_index: int,
    root_hex: str,
) -> bool:
    """Verify a leaf Merkle proof locally with identical domain-separated rules to Solidity V2."""
    try:
        current = _normalize_hex32(leaf_hex)
        expected_root = _normalize_hex32(root_hex)
        idx = int(leaf_index)
        for sibling_hex in proof:
            sibling = _normalize_hex32(sibling_hex)
            if idx % 2 == 1:
                current = _parent_digest_bytes(sibling, current)
            else:
                current = _parent_digest_bytes(current, sibling)
            idx //= 2
        return current == expected_root and idx == 0
    except Exception:
        return False
