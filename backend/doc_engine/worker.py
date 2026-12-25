"""GitHub Actions / CLI worker for server-side document issue & verification jobs."""

from __future__ import annotations

import argparse
import os
import secrets
import sys
from datetime import datetime, timezone
from typing import Any

import requests

from .chain import anchor_document, verify_onchain
from .extractor import detect_document_type, extract_critical_fields, extract_text
from .merkle import build_merkle_tree
from .scorer import find_best_candidate, score_document


class SupabaseRest:
    def __init__(self, url: str, service_key: str) -> None:
        self.base = url.rstrip("/")
        self.headers = {
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
        }

    def select(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]:
        r = requests.get(f"{self.base}/rest/v1/{table}", headers=self.headers, params=params, timeout=30)
        r.raise_for_status()
        return r.json()

    def insert(self, table: str, payload: dict[str, Any] | list[dict[str, Any]]) -> Any:
        headers = {**self.headers, "Prefer": "return=representation"}
        r = requests.post(f"{self.base}/rest/v1/{table}", headers=headers, json=payload, timeout=30)
        r.raise_for_status()
        return r.json()

    def update(self, table: str, match_params: dict[str, str], payload: dict[str, Any]) -> Any:
        headers = {**self.headers, "Prefer": "return=representation"}
        r = requests.patch(f"{self.base}/rest/v1/{table}", headers=headers, params=match_params, json=payload, timeout=30)
        r.raise_for_status()
        return r.json()

    def rpc(self, fn_name: str, payload: dict[str, Any]) -> Any:
        r = requests.post(f"{self.base}/rest/v1/rpc/{fn_name}", headers=self.headers, json=payload, timeout=30)
        r.raise_for_status()
        return r.json() if r.text else None

    def download_storage(self, bucket: str, storage_path: str) -> bytes:
        clean_path = storage_path.lstrip("/")
        r = requests.get(
            f"{self.base}/storage/v1/object/{bucket}/{clean_path}",
            headers={"apikey": self.headers["apikey"], "Authorization": self.headers["Authorization"]},
            timeout=60,
        )
        r.raise_for_status()
        return r.content


def _pin_to_pinata(file_bytes: bytes, file_name: str) -> dict[str, str]:
    jwt = os.getenv("PINATA_JWT") or ""
    if not jwt:
        return {"cid": "", "url": ""}
    resp = requests.post(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        headers={"Authorization": f"Bearer {jwt}"},
        files={"file": (file_name, file_bytes)},
        timeout=60,
    )
    resp.raise_for_status()
    cid = resp.json().get("IpfsHash", "")
    return {"cid": cid, "url": f"https://gateway.pinata.cloud/ipfs/{cid}" if cid else ""}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _process_issue(db: SupabaseRest, job: dict[str, Any], file_bytes: bytes) -> dict[str, Any]:
    extracted = extract_text(file_bytes, job["file_name"], job.get("mime_type") or "")
    raw_text = extracted["raw_text"]
    if not raw_text or len(raw_text.strip()) < 2:
        raise ValueError("No readable text could be extracted from this document.")

    merkle = build_merkle_tree(raw_text, file_bytes=file_bytes)
    if not merkle["merkle_root"]:
        raise ValueError("Document produced an empty Merkle root.")

    doc_type = detect_document_type(raw_text)
    critical_fields = extract_critical_fields(raw_text)
    tracking_id = (job.get("tracking_id") or "").strip() or f"DOC-{secrets.token_hex(4).upper()}"

    pin = _pin_to_pinata(file_bytes, job["file_name"])
    anchor_on_chain = bool(job.get("anchor_on_blockchain", False))
    anchor_process_on_chain = bool(job.get("anchor_process_on_blockchain", False))

    if anchor_on_chain:
        chain_res = anchor_document(
            doc_id=tracking_id,
            org_id=job.get("org_id") or "platform",
            merkle_root=merkle["merkle_root"],
            file_hash=merkle["file_hash"],
            content_hash=merkle["content_hash"],
            ipfs_cid=pin["cid"],
            total_chunks=merkle["total_chunks"],
            total_tokens=merkle["total_tokens"],
            doc_type=doc_type,
            actor_user_id=job.get("user_id") or "",
            db=db,
        )
        if (os.getenv("REQUIRE_ONCHAIN") or "").lower() == "true" and chain_res["onchain_status"] != "anchored":
            raise RuntimeError(f"On-chain anchoring failed with status={chain_res['onchain_status']}")
        anchor_status = "anchored" if chain_res["onchain_status"] == "anchored" else "pending"
        doc_status = anchor_status
        doc_state = "blockchain_anchored" if anchor_status == "anchored" else "submitted"
        verification_mode = "blockchain_and_db" if anchor_status == "anchored" else "database_ledger"
    else:
        chain_res = {
            "onchain_status": "offchain_db",
            "tx_hash": "",
            "block_hash": "",
            "block_number": None,
            "explorer_url": "",
            "network": "database_ledger",
            "contract_address": "",
            "relayer_address": "",
            "key_id_label": "",
            "signer_address": "",
            "ecdsa_signature": "",
        }
        anchor_status = "offchain_db"
        doc_status = "verified"
        doc_state = "verified_ledger"
        verification_mode = "database_ledger"

    extracted_data: dict[str, Any] = {
        **(critical_fields.get("named_fields") or {}),
        "certificate_id": tracking_id,
        "totalChunks": merkle["total_chunks"],
        "totalTokens": merkle["total_tokens"],
        "wordCount": merkle["word_count"],
        "extraction_method": extracted["method"],
        "ocr_used": extracted["ocr_used"],
    }

    doc_payload = {
        "user_id": job["user_id"],
        "org_id": job.get("org_id"),
        "document_name": job["file_name"],
        "document_type": doc_type,
        "file_hash": merkle["file_hash"],
        "content_hash": merkle["content_hash"],
        "merkle_root": merkle["merkle_root"],
        "normalized_text": merkle["normalized_text"],
        "critical_fields": critical_fields,
        "chunk_hashes": merkle["chunk_hashes"],
        "word_hashes": merkle["word_hashes"],
        "shingle_hashes": merkle["shingle_hashes"],
        "word_count": merkle["word_count"],
        "anchor_on_blockchain": anchor_on_chain,
        "anchor_process_on_blockchain": anchor_process_on_chain,
        "ocr_model": extracted["method"],
        "verification_score": None,
        "score_breakdown": {
            "issuance_mode": "blockchain_and_db" if anchor_on_chain else "database_ledger",
            "file_hash_recorded": True,
            "content_hash_recorded": True,
            "merkle_root_recorded": True,
            "word_hashes_recorded": True,
            "word_count": merkle["word_count"],
        },
        "storage_path": job["storage_path"],
        "extracted_data": extracted_data,
        "knowledge_graph": {"nodes": list(extracted_data.keys()), "edges": []},
        "ai_validation": {
            "status": doc_status,
            "explanation": (
                "Server-extracted, word-hashed, Merkle-hashed, and anchored on-chain; independent verification occurs on lookup."
                if anchor_on_chain
                else "Extracted, word-hashed, and stored in the GrowHaz Database Ledger (blockchain anchoring optional)."
            ),
        },
        "status": doc_status,
        "document_state": doc_state,
        "issuer_user_id": job.get("user_id"),
        "issuer_key_id": chain_res.get("key_id_label") or "",
        "issuer_ecdsa_address": chain_res.get("signer_address") or "",
        "issuer_signature": chain_res.get("ecdsa_signature") or "",
        "tracking_id": tracking_id,
        "ipfs_cid": pin["cid"] or None,
        "ipfs_url": pin["url"] or None,
        "anchor_status": anchor_status,
        "anchor_cost_coins": job.get("coins_charged") or 0,
        "blockchain_tx": chain_res["tx_hash"] or None,
        "chain_tx_hash": chain_res["tx_hash"] or None,
        "chain_block_hash": chain_res["block_hash"] or None,
        "chain_block_number": chain_res["block_number"],
        "chain_contract_address": chain_res["contract_address"] or None,
        "chain_issuer_address": chain_res["relayer_address"] or None,
        "chain_network": chain_res["network"],
        "chain_explorer_url": chain_res["explorer_url"] or None,
        "anchored_at": _now_iso() if anchor_status == "anchored" else None,
        "last_updated": _now_iso(),
    }

    inserted_rows = db.insert("verified_documents", doc_payload)
    doc_row = inserted_rows[0]

    if chain_res.get("tx_hash"):
        try:
            db.insert(
                "blockchain_merkle_documents",
                {
                    "transaction_hash": chain_res["tx_hash"],
                    "block_hash": chain_res["block_hash"],
                    "block_number": chain_res["block_number"] or 0,
                    "contract_address": chain_res["contract_address"],
                    "wallet_address": chain_res["relayer_address"],
                    "merkle_root": merkle["merkle_root"],
                    "file_hash": merkle["file_hash"],
                    "content_hash": merkle["content_hash"],
                    "total_chunks": merkle["total_chunks"],
                    "total_tokens": merkle["total_tokens"],
                    "ipfs_cid": pin["cid"] or None,
                    "ipfs_url": pin["url"] or None,
                    "document_name": job["file_name"],
                    "document_type": doc_type,
                    "verified_document_id": doc_row["id"],
                    "event_type": "DocumentRegistered",
                },
            )
        except Exception as exc:
            print(f"[worker] blockchain_merkle_documents insert warning: {exc}", file=sys.stderr)

    try:
        db.insert(
            "trust_verification_steps",
            [
                {
                    "document_id": doc_row["id"],
                    "org_id": job.get("org_id"),
                    "step_order": 1,
                    "step_name": f"Server Extraction ({extracted['method']})",
                    "status": "completed",
                    "verified_by": "Growhaz Server Worker",
                    "notes": f"Extracted {merkle['total_tokens']} tokens into {merkle['total_chunks']} Merkle chunk(s).",
                },
                {
                    "document_id": doc_row["id"],
                    "org_id": job.get("org_id"),
                    "step_order": 2,
                    "step_name": "Merkle Root & Critical Fields Committed",
                    "status": "completed",
                    "verified_by": "Growhaz Server Worker",
                    "notes": f"Merkle root {merkle['merkle_root'][:16]}...",
                },
                {
                    "document_id": doc_row["id"],
                    "org_id": job.get("org_id"),
                    "step_order": 3,
                    "step_name": f"Anchored on {chain_res['network']}" if anchor_status == "anchored" else "Recorded on Verification Ledger",
                    "status": "completed",
                    "verified_by": "Growhaz Gasless Relayer",
                    "tx_hash": chain_res["tx_hash"],
                    "notes": f"Block #{chain_res['block_number']}" if chain_res["block_number"] else "Pending on-chain signer",
                },
            ],
        )
    except Exception as exc:
        print(f"[worker] trust_verification_steps warning: {exc}", file=sys.stderr)

    result = {
        "job_id": job["id"],
        "document_id": doc_row["id"],
        "document_type": doc_type,
        "extracted_data": extracted_data,
        "knowledge_graph": doc_payload["knowledge_graph"],
        "validation": {
            "status": doc_status,
            "explanation": (
                f"Document extracted on server ({extracted['method']}) and anchored on {chain_res['network']} (awaiting verification when queried)."
                if anchor_status == "anchored"
                else f"Document extracted ({extracted['method']}), word-hashed ({merkle['word_count']} words), and saved to the GrowHaz Database Ledger."
            ),
        },
        "verification_mode": verification_mode,
        "ocr_model": extracted["method"],
        "file_hash": merkle["file_hash"],
        "content_hash": merkle["content_hash"],
        "tracking_id": tracking_id,
        "verification_score": None,
        "score_breakdown": doc_payload["score_breakdown"],
        "match_tier": "ISSUED_ANCHORED",
        "chain_tx_hash": chain_res["tx_hash"],
        "chain_block_number": chain_res["block_number"],
        "chain_network": chain_res["network"],
        "chain_explorer_url": chain_res["explorer_url"],
        "merkle": {
            "cleanedText": merkle["normalized_text"],
            "tokens": [],
            "chunks": [],
            "chunkHashes": merkle["chunk_hashes"],
            "merkleRoot": merkle["merkle_root"],
            "totalTokens": merkle["total_tokens"],
            "totalChunks": merkle["total_chunks"],
            "tree": [],
        },
    }
    return {"document_id": doc_row["id"], "result": result}


def _process_verify(db: SupabaseRest, job: dict[str, Any], file_bytes: bytes) -> dict[str, Any]:
    extracted = extract_text(file_bytes, job["file_name"], job.get("mime_type") or "")
    raw_text = extracted["raw_text"]
    merkle = build_merkle_tree(raw_text, file_bytes=file_bytes)
    critical_fields = extract_critical_fields(raw_text)
    doc_type = detect_document_type(raw_text)

    uploaded = {
        "raw_text": raw_text,
        "file_hash": merkle["file_hash"],
        "content_hash": merkle["content_hash"],
        "merkle_root": merkle["merkle_root"],
        "normalized_text": merkle["normalized_text"],
        "chunk_hashes": merkle["chunk_hashes"],
        "shingle_hashes": merkle["shingle_hashes"],
        "word_hashes": merkle["word_hashes"],
        "critical_fields": critical_fields,
    }

    tracking_id = (job.get("tracking_id") or "").strip() or None
    candidates: list[dict[str, Any]] = []

    if tracking_id:
        candidates.extend(db.select("verified_documents", {"tracking_id": f"eq.{tracking_id}", "select": "*"}))

    if not candidates:
        candidates.extend(
            db.select(
                "verified_documents",
                {
                    "or": f"(file_hash.eq.{merkle['file_hash']},content_hash.eq.{merkle['content_hash']},merkle_root.eq.{merkle['merkle_root']})",
                    "select": "*",
                    "limit": "5",
                },
            )
        )

    if not candidates:
        candidates = db.select(
            "verified_documents",
            {
                "select": "*",
                "order": "created_at.desc",
                "limit": "100",
            },
        )

    matched, scored = find_best_candidate(uploaded, candidates, tracking_id=tracking_id)

    onchain_doc: dict[str, Any] | None = None
    is_onchain_doc = False
    if matched:
        is_onchain_doc = bool(
            matched.get("anchor_on_blockchain")
            or matched.get("anchor_status") == "anchored"
            or matched.get("status") == "anchored"
            or matched.get("document_state") == "blockchain_anchored"
            or matched.get("chain_tx_hash")
        )
        if is_onchain_doc:
            onchain_doc = verify_onchain(
                doc_id=matched.get("tracking_id") or matched.get("id") or "",
                merkle_root=matched.get("merkle_root") or "",
                file_hash=matched.get("file_hash") or "",
                content_hash=matched.get("content_hash") or "",
            )
        scored = score_document(uploaded, matched, onchain_status=onchain_doc)

    if matched and scored:
        verdict = scored["verdict"]
        overall_score = scored["overall_score"]
        explanation = scored["explanation"]
        file_hash_match = scored["file_hash_match"]
        content_hash_match = scored["content_hash_match"]
        merkle_root_match = scored["merkle_root_match"]
        score_breakdown = scored["score_breakdown"]
        word_diffs = scored["word_diffs"]
        match_tier = scored["match_tier"]

        # Enforce live Arbitrum One V2 contract status precedence (never trust DB status alone)
        if onchain_doc:
            chain_status = onchain_doc.get("onchain_status")
            if not onchain_doc.get("reachable", True) or chain_status in ("rpc_unreachable", "unconfigured", "web3_missing"):
                verdict = "inconclusive"
                match_tier = "CHAIN_UNREACHABLE"
                explanation = "Blockchain verification unavailable; cannot confirm authenticity."
            elif onchain_doc.get("revoked") or matched.get("status") == "revoked":
                verdict = "revoked"
                overall_score = 0.0
                match_tier = "REVOKED_ON_CHAIN"
                explanation = "Document has been revoked on-chain."
            elif onchain_doc.get("superseded") or matched.get("document_state") == "superseded":
                verdict = "superseded"
                overall_score = 0.0
                match_tier = "SUPERSEDED_ON_CHAIN"
                explanation = "Document has been superseded by a newer version."
            elif chain_status == "PENDING_APPROVAL" or matched.get("document_state") == "pending_approval":
                verdict = "pending_approval"
                match_tier = "PENDING_APPROVAL"
                explanation = "Document is awaiting second-party approver confirmation on-chain."
            elif onchain_doc.get("exists") and not (
                onchain_doc.get("org_active") and onchain_doc.get("issuer_key_active")
            ):
                verdict = "verification_failed"
                overall_score = 0.0
                match_tier = "ISSUER_OR_ORG_INACTIVE"
                explanation = "Issuing organization or issuer signing key is not active on-chain."
    else:
        verdict = "tampered"
        overall_score = 0.0
        explanation = "No matching record found on-chain or in the verification ledger."
        file_hash_match = False
        content_hash_match = False
        merkle_root_match = False
        score_breakdown = {
            "overall_score": 0.0,
            "match_tier": "NOT_FOUND",
            "file_hash_match": False,
            "content_hash_match": False,
            "merkle_root_match": False,
            "critical_fields_match": False,
        }
        word_diffs = []
        match_tier = "NOT_FOUND"

    try:
        db.insert(
            "verification_logs",
            {
                "user_id": job["user_id"],
                "document_name": job["file_name"],
                "file_hash": merkle["file_hash"],
                "content_hash": merkle["content_hash"],
                "file_hash_match": file_hash_match,
                "content_hash_match": content_hash_match,
                "status": verdict,
                "matched_document_id": matched["id"] if matched else None,
                "extracted_data": critical_fields.get("named_fields") or {},
                "verification_score": overall_score,
                "score_breakdown": score_breakdown,
            },
        )
    except Exception as exc:
        print(f"[worker] verification_logs warning: {exc}", file=sys.stderr)

    result = {
        "job_id": job["id"],
        "document_id": matched["id"] if matched else None,
        "document_type": matched.get("document_type") if matched else doc_type,
        "extracted_data": (matched.get("extracted_data") if matched else critical_fields.get("named_fields")) or {},
        "knowledge_graph": (matched.get("knowledge_graph") if matched else {"nodes": [], "edges": []}) or {"nodes": [], "edges": []},
        "validation": {
            "status": verdict,
            "issues": scored.get("mismatched_fields", []) if scored else [],
            "explanation": explanation,
        },
        "file_hash": merkle["file_hash"],
        "content_hash": merkle["content_hash"],
        "tracking_id": matched.get("tracking_id") if matched else tracking_id,
        "matched": matched,
        "fileHashMatch": file_hash_match,
        "contentHashMatch": content_hash_match,
        "merkleRootMatch": merkle_root_match,
        "verification_score": overall_score,
        "score_breakdown": score_breakdown,
        "word_diffs": word_diffs,
        "match_tier": match_tier,
        "verification_mode": "blockchain_and_db" if is_onchain_doc else "database_ledger",
        "ocr_model": extracted["method"],
        "onChainDoc": onchain_doc,
        "chain_tx_hash": matched.get("chain_tx_hash") if matched else None,
        "chain_network": matched.get("chain_network") if matched else None,
        "chain_explorer_url": matched.get("chain_explorer_url") if matched else None,
        "merkle": {
            "cleanedText": merkle["normalized_text"],
            "tokens": [],
            "chunks": [],
            "chunkHashes": merkle["chunk_hashes"],
            "merkleRoot": merkle["merkle_root"],
            "totalTokens": merkle["total_tokens"],
            "totalChunks": merkle["total_chunks"],
            "tree": [],
        },
    }
    return {"document_id": matched["id"] if matched else None, "result": result}


def run_job(job_id: str) -> None:
    supabase_url = os.environ["SUPABASE_URL"]
    service_key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    db = SupabaseRest(supabase_url, service_key)

    rows = db.select("document_jobs", {"id": f"eq.{job_id}", "select": "*"})
    if not rows:
        raise RuntimeError(f"document_jobs row not found: {job_id}")
    job = rows[0]

    # Idempotency guard: never re-charge or re-anchor an already completed job
    if job.get("status") == "complete" and job.get("result"):
        print(f"[worker] job {job_id} already complete; skipping duplicate execution.")
        return

    attempt_count = int(job.get("attempt_count") or 0) + 1
    max_attempts = int(job.get("max_attempts") or 3)

    db.update(
        "document_jobs",
        {"id": f"eq.{job_id}"},
        {
            "status": "processing",
            "attempt_count": attempt_count,
            "last_attempt_at": _now_iso(),
            "updated_at": _now_iso(),
        },
    )

    try:
        file_bytes = db.download_storage("verified-documents", job["storage_path"])
        if job["mode"] == "issue":
            outcome = _process_issue(db, job, file_bytes)
        else:
            outcome = _process_verify(db, job, file_bytes)

        db.update(
            "document_jobs",
            {"id": f"eq.{job_id}"},
            {
                "status": "complete",
                "document_id": outcome["document_id"],
                "result": outcome["result"],
                "error_message": None,
                "updated_at": _now_iso(),
            },
        )
    except Exception as exc:
        err_msg = str(exc)
        print(f"[worker] job {job_id} failed: {err_msg}", file=sys.stderr)
        coins = int(job.get("coins_charged") or 0)
        if coins > 0:
            try:
                db.rpc(
                    "update_coin_balance",
                    {
                        "p_user_id": job["user_id"],
                        "p_amount": coins,
                        "p_type": "refund",
                        "p_description": f"Refund: document job failed ({job['file_name']})",
                        "p_reference_id": job_id,
                        "p_razorpay_payment_id": None,
                        "p_razorpay_order_id": None,
                    },
                )
            except Exception as ref_exc:
                print(f"[worker] coin refund failed for {job_id}: {ref_exc}", file=sys.stderr)

        is_dead_letter = attempt_count >= max_attempts
        db.update(
            "document_jobs",
            {"id": f"eq.{job_id}"},
            {
                "status": "failed",
                "dead_lettered": is_dead_letter,
                "error_message": err_msg,
                "updated_at": _now_iso(),
            },
        )
        raise


def main() -> None:
    parser = argparse.ArgumentParser(description="Growhaz server-side document verification worker")
    parser.add_argument("--job-id", required=True, help="UUID of row in public.document_jobs")
    args = parser.parse_args()
    run_job(args.job_id)


if __name__ == "__main__":
    main()
