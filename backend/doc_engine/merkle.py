"""Deterministic normalization, SHA-256 hashing, chunking, shingles, and Merkle tree builder."""

from __future__ import annotations

import hashlib
import re
import unicodedata
from typing import Any


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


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
    """Run the full deterministic normalization + chunking + Merkle root pipeline."""
    normalized = normalize_for_merkle(raw_text)
    tokens = tokenize(normalized)
    chunks = create_chunks(tokens, chunk_size=chunk_size)
    chunk_hashes = [{"index": idx, "hash": sha256_text(ch)} for idx, ch in enumerate(chunks)]

    root = ""
    levels: list[list[str]] = []
    if chunk_hashes:
        current = [c["hash"] for c in chunk_hashes]
        levels.append(current)
        while len(current) > 1:
            next_level: list[str] = []
            for i in range(0, len(current), 2):
                left = current[i]
                right = current[i + 1] if i + 1 < len(current) else left
                next_level.append(sha256_text(left + right))
            levels.append(next_level)
            current = next_level
        root = current[0]

    shingle_k = 2 if len(tokens) < 10 else 3
    shingle_hashes = compute_shingle_hashes(tokens, k=shingle_k)

    return {
        "file_hash": sha256_bytes(file_bytes) if file_bytes is not None else "",
        "normalized_text": normalized,
        "content_hash": sha256_text(normalized) if normalized else "",
        "merkle_root": root,
        "chunk_hashes": chunk_hashes,
        "shingle_hashes": shingle_hashes,
        "total_tokens": len(tokens),
        "total_chunks": len(chunks),
        "levels": levels,
    }
