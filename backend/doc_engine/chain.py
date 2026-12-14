"""Arbitrum One / EVM V2 relayer, AES-256-GCM key unwrap, EIP-712 signer, and verifier."""

from __future__ import annotations

import base64
import hashlib
import json
import os
import re
import secrets
import time
from typing import Any, Callable, TypeVar

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

T = TypeVar("T")

ROLE_ORG_ADMIN = 1
ROLE_ISSUER = 2
ROLE_REVOKER = 4
ROLE_OPERATOR = 8
ROLE_APPROVER = 16
ROLE_OPS_WITHOUT_APPROVER = ROLE_ISSUER | ROLE_REVOKER | ROLE_OPERATOR  # 14

DOCUMENT_STATUS_NAMES = {
    0: "NONE",
    1: "PENDING_APPROVAL",
    2: "ACTIVE",
    3: "REVOKED",
    4: "SUPERSEDED",
}

BYTES32_RE = re.compile(r"^0x[0-9a-fA-F]{64}$")
HEX64_RE = re.compile(r"^[0-9a-fA-F]{64}$")

GROWHAZ_TRUST_V2_ABI = [
    {
        "inputs": [],
        "name": "PLATFORM_ORG_ID",
        "outputs": [{"internalType": "bytes32", "name": "", "type": "bytes32"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "domainSeparator",
        "outputs": [{"internalType": "bytes32", "name": "", "type": "bytes32"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "address", "name": "", "type": "address"}],
        "name": "nonces",
        "outputs": [{"internalType": "uint256", "name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "bytes32", "name": "_orgId", "type": "bytes32"}],
        "name": "getOrganization",
        "outputs": [
            {
                "components": [
                    {"internalType": "bytes32", "name": "orgId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "metadataCommitment", "type": "bytes32"},
                    {"internalType": "address", "name": "orgAdmin", "type": "address"},
                    {"internalType": "bool", "name": "active", "type": "bool"},
                    {"internalType": "bool", "name": "requireApproval", "type": "bool"},
                    {"internalType": "uint64", "name": "registeredAt", "type": "uint64"},
                    {"internalType": "uint64", "name": "updatedAt", "type": "uint64"},
                    {"internalType": "bool", "name": "exists", "type": "bool"},
                ],
                "internalType": "struct GrowhazTrustRegistry.Organization",
                "name": "",
                "type": "tuple",
            }
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "bytes32", "name": "_orgId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_metadataCommitment", "type": "bytes32"},
            {"internalType": "address", "name": "_orgAdmin", "type": "address"},
            {"internalType": "bool", "name": "_requireApproval", "type": "bool"},
        ],
        "name": "registerOrganization",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "bytes32", "name": "_keyId", "type": "bytes32"}],
        "name": "getIssuerKey",
        "outputs": [
            {
                "components": [
                    {"internalType": "bytes32", "name": "keyId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "orgId", "type": "bytes32"},
                    {"internalType": "address", "name": "ecdsaSigner", "type": "address"},
                    {"internalType": "bytes32", "name": "actorIdentityHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "pqcPublicKeyHash", "type": "bytes32"},
                    {"internalType": "uint32", "name": "keyVersion", "type": "uint32"},
                    {"internalType": "uint8", "name": "roleMask", "type": "uint8"},
                    {"internalType": "bool", "name": "active", "type": "bool"},
                    {"internalType": "uint64", "name": "registeredAt", "type": "uint64"},
                    {"internalType": "uint64", "name": "expiresAt", "type": "uint64"},
                    {"internalType": "uint64", "name": "revokedAt", "type": "uint64"},
                    {"internalType": "bool", "name": "exists", "type": "bool"},
                ],
                "internalType": "struct GrowhazTrustRegistry.IssuerKey",
                "name": "",
                "type": "tuple",
            }
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "bytes32", "name": "_keyId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_orgId", "type": "bytes32"},
            {"internalType": "address", "name": "_ecdsaSigner", "type": "address"},
            {"internalType": "bytes32", "name": "_actorIdentityHash", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_pqcPublicKeyHash", "type": "bytes32"},
            {"internalType": "uint32", "name": "_keyVersion", "type": "uint32"},
            {"internalType": "uint8", "name": "_roleMask", "type": "uint8"},
            {"internalType": "uint64", "name": "_expiresAt", "type": "uint64"},
        ],
        "name": "registerIssuerKey",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "bytes32", "name": "_keyId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_orgId", "type": "bytes32"},
            {"internalType": "address", "name": "_ecdsaSigner", "type": "address"},
            {"internalType": "bytes32", "name": "_actorIdentityHash", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_pqcPublicKeyHash", "type": "bytes32"},
            {"internalType": "uint32", "name": "_keyVersion", "type": "uint32"},
            {"internalType": "uint8", "name": "_roleMask", "type": "uint8"},
            {"internalType": "uint64", "name": "_expiresAt", "type": "uint64"},
            {"internalType": "uint256", "name": "_deadline", "type": "uint256"},
            {"internalType": "bytes", "name": "_orgAdminSig", "type": "bytes"},
        ],
        "name": "registerIssuerKeyBySig",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [
            {
                "components": [
                    {"internalType": "bytes32", "name": "docId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "orgId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "merkleRoot", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "fileHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "contentHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "storageCommitment", "type": "bytes32"},
                    {"internalType": "uint32", "name": "totalChunks", "type": "uint32"},
                    {"internalType": "uint32", "name": "totalTokens", "type": "uint32"},
                    {"internalType": "bytes32", "name": "docTypeHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "previousDocId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "keyId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "pqcSignatureHash", "type": "bytes32"},
                    {"internalType": "uint256", "name": "deadline", "type": "uint256"},
                ],
                "internalType": "struct GrowhazTrustRegistry.AnchorInput",
                "name": "p",
                "type": "tuple",
            },
            {"internalType": "bytes", "name": "_issuerSig", "type": "bytes"},
        ],
        "name": "anchorDocument",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "bytes32", "name": "_docId", "type": "bytes32"}],
        "name": "getDocument",
        "outputs": [
            {
                "components": [
                    {"internalType": "bytes32", "name": "docId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "orgId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "merkleRoot", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "fileHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "contentHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "storageCommitment", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "docTypeHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "issuerKeyId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "approverKeyId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "previousDocId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "supersededByDocId", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "pqcSignatureHash", "type": "bytes32"},
                    {"internalType": "bytes32", "name": "revokeReasonHash", "type": "bytes32"},
                    {"internalType": "uint32", "name": "version", "type": "uint32"},
                    {"internalType": "uint32", "name": "totalChunks", "type": "uint32"},
                    {"internalType": "uint32", "name": "totalTokens", "type": "uint32"},
                    {"internalType": "uint64", "name": "anchoredAt", "type": "uint64"},
                    {"internalType": "uint64", "name": "updatedAt", "type": "uint64"},
                    {"internalType": "uint8", "name": "status", "type": "uint8"},
                    {"internalType": "uint8", "name": "currentStage", "type": "uint8"},
                    {"internalType": "bool", "name": "exists", "type": "bool"},
                ],
                "internalType": "struct GrowhazTrustRegistry.DocumentRecord",
                "name": "",
                "type": "tuple",
            }
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "bytes32", "name": "_docId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_leaf", "type": "bytes32"},
            {"internalType": "bytes32[]", "name": "_proof", "type": "bytes32[]"},
            {"internalType": "uint256", "name": "_leafIndex", "type": "uint256"},
            {"internalType": "uint256", "name": "_expectedTreeDepth", "type": "uint256"},
        ],
        "name": "verifyMerkleProof",
        "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "bytes32", "name": "_docId", "type": "bytes32"},
            {"internalType": "bytes32", "name": "_leaf", "type": "bytes32"},
            {"internalType": "bytes32[]", "name": "_proof", "type": "bytes32[]"},
            {"internalType": "uint256", "name": "_leafIndex", "type": "uint256"},
            {"internalType": "uint256", "name": "_expectedTreeDepth", "type": "uint256"},
        ],
        "name": "verifyHistoricalMerkleProof",
        "outputs": [
            {"internalType": "bool", "name": "matchesRoot", "type": "bool"},
            {"internalType": "uint8", "name": "currentStatus", "type": "uint8"},
            {"internalType": "bytes32", "name": "supersededByDocId", "type": "bytes32"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
]

ZERO_BYTES32 = "0x" + ("00" * 32)
ZERO_BYTES32_BYTES = b"\x00" * 32


def _sha256_prefixed(text: str) -> str:
    return "0x" + hashlib.sha256(text.encode("utf-8")).hexdigest()


def to_bytes32_hex(value: str, domain_prefix: str = "growhaz:hash:") -> str:
    trimmed = (value or "").strip()
    if not trimmed:
        return ZERO_BYTES32
    if BYTES32_RE.match(trimmed):
        return trimmed.lower()
    if HEX64_RE.match(trimmed):
        return "0x" + trimmed.lower()
    return _sha256_prefixed(f"{domain_prefix}{trimmed}")


def canonical_org_id(org_id: str) -> str:
    trimmed = (org_id or "").strip()
    if not trimmed:
        raise ValueError("org_id is required")
    if trimmed in ("platform", "GROWHAZ_PLATFORM"):
        from web3 import Web3
        return "0x" + Web3.keccak(text="GROWHAZ_PLATFORM").hex().lstrip("0x")
    return to_bytes32_hex(trimmed, "growhaz:org:")


def canonical_doc_id(doc_id: str) -> str:
    trimmed = (doc_id or "").strip()
    if not trimmed:
        raise ValueError("doc_id is required")
    return to_bytes32_hex(trimmed, "growhaz:doc:")


def canonical_key_id(key_label: str) -> str:
    return _sha256_prefixed(f"growhaz:key:{key_label}")


def build_actor_identity_hash(user_id: str, org_id: str) -> str:
    return _sha256_prefixed(f"growhaz:actor-identity:{org_id.strip().lower()}:{user_id.strip().lower()}")


def _bytes32(hex_str: str) -> bytes:
    clean = hex_str.lower()
    if clean.startswith("0x"):
        clean = clean[2:]
    raw = bytes.fromhex(clean)
    if len(raw) != 32:
        raise ValueError(f"Expected 32 bytes, got {len(raw)}")
    return raw


def _get_kek(kms_secret: str | None = None) -> bytes:
    configured = (
        kms_secret
        or os.getenv("KMS_ENCRYPTION_KEY")
        or os.getenv("ISSUER_KEY_WRAP_SECRET")
        or ""
    ).strip()
    if not configured:
        raise RuntimeError("KMS_ENCRYPTION_KEY is required to wrap/unwrap independent issuer keys")
    return hashlib.sha256(configured.encode("utf-8")).digest()


def _key_aad(org_id: str, user_id: str, key_id_label: str) -> bytes:
    return f"growhaz:issuer-key:v2:{org_id}:{user_id}:{key_id_label}".encode("utf-8")


def wrap_private_key(plaintext_secret: str, aad: str | bytes, kms_secret: str | None = None) -> str:
    kek = _get_kek(kms_secret)
    iv = secrets.token_bytes(12)
    aad_bytes = aad.encode("utf-8") if isinstance(aad, str) else aad
    aesgcm = AESGCM(kek)
    encrypted = aesgcm.encrypt(iv, plaintext_secret.encode("utf-8"), aad_bytes)
    ct, tag = encrypted[:-16], encrypted[-16:]
    return json.dumps({
        "v": 1,
        "alg": "AES-256-GCM",
        "iv": base64.b64encode(iv).decode("ascii"),
        "tag": base64.b64encode(tag).decode("ascii"),
        "ct": base64.b64encode(ct).decode("ascii"),
    })


def unwrap_private_key(wrapped_json: str, aad: str | bytes, kms_secret: str | None = None) -> str:
    env = json.loads(wrapped_json)
    if env.get("v") != 1 or env.get("alg") != "AES-256-GCM":
        raise ValueError("Unsupported wrapped key format")
    kek = _get_kek(kms_secret)
    iv = base64.b64decode(env["iv"])
    tag = base64.b64decode(env["tag"])
    ct = base64.b64decode(env["ct"])
    aad_bytes = aad.encode("utf-8") if isinstance(aad, str) else aad
    aesgcm = AESGCM(kek)
    return aesgcm.decrypt(iv, ct + tag, aad_bytes).decode("utf-8")


def get_chain_config() -> dict[str, str]:
    network = os.getenv("CHAIN_NETWORK") or "arbitrumOne"
    default_explorer = "https://arbiscan.io" if network == "arbitrumOne" else "https://sepolia.arbiscan.io"
    return {
        "rpc_url": os.getenv("ARBITRUM_RPC_URL") or os.getenv("BLOCKCHAIN_RPC_URL") or "",
        "private_key": os.getenv("BLOCKCHAIN_PRIVATE_KEY") or "",
        "contract_address": os.getenv("TRUST_REGISTRY_ADDRESS") or "",
        "network": network,
        "explorer_url": os.getenv("CHAIN_EXPLORER_URL") or default_explorer,
    }


def _with_retry(fn: Callable[[], T], attempts: int = 3, base_delay: float = 1.0) -> T:
    last_err: Exception | None = None
    for idx in range(attempts):
        try:
            return fn()
        except Exception as exc:
            last_err = exc
            if idx + 1 < attempts:
                time.sleep(base_delay * (2 ** idx))
    raise last_err if last_err else RuntimeError("RPC operation failed")


def _assert_v2_contract(contract: Any) -> None:
    """Confirm the configured contract address is a GrowhazTrustRegistry V2 deployment."""
    try:
        sep = contract.functions.domainSeparator().call()
        plat = contract.functions.PLATFORM_ORG_ID().call()
        if not sep or sep == ZERO_BYTES32_BYTES or not plat:
            raise RuntimeError("Invalid V2 contract response")
    except Exception as exc:
        raise RuntimeError(
            f"Configured TRUST_REGISTRY_ADDRESS does not implement GrowhazTrustRegistry V2: {exc}"
        ) from exc


def _build_gas_params(w3: Any) -> dict[str, int]:
    latest = w3.eth.get_block("latest")
    base_fee = latest.get("baseFeePerGas")
    if base_fee is not None:
        priority_fee = w3.to_wei(0.01, "gwei")
        max_fee = int(base_fee * 1.35) + priority_fee
        return {
            "maxFeePerGas": max_fee,
            "maxPriorityFeePerGas": priority_fee,
        }
    return {"gasPrice": int(w3.eth.gas_price * 1.2)}


def _send_contract_tx(w3: Any, account: Any, relayer_privkey: str, fn: Any) -> Any:
    nonce = w3.eth.get_transaction_count(account.address, "pending")
    gas_estimate = fn.estimate_gas({"from": account.address})
    tx_params: dict[str, Any] = {
        "from": account.address,
        "nonce": nonce,
        "gas": int(gas_estimate * 1.25),
        "chainId": w3.eth.chain_id,
        **_build_gas_params(w3),
    }
    tx = fn.build_transaction(tx_params)
    signed = w3.eth.account.sign_transaction(tx, private_key=relayer_privkey)
    tx_hash_bytes = _with_retry(lambda: w3.eth.send_raw_transaction(signed.raw_transaction))
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash_bytes, timeout=180)
    if receipt.status != 1:
        raise RuntimeError(f"Transaction reverted on-chain: {receipt.transactionHash.hex()}")
    return receipt


def _get_or_create_issuer_signer(
    *,
    db: Any | None,
    org_id: str,
    user_id: str,
    required_role_bit: int = ROLE_ISSUER,
) -> dict[str, Any]:
    from eth_account import Account

    if db is not None:
        rows = db.select(
            "trust_issuer_keys",
            {
                "org_id": f"eq.{org_id}",
                "user_id": f"eq.{user_id}",
                "status": "eq.active",
                "order": "key_version.desc",
                "limit": "10",
            },
        )
        for row in rows:
            if (int(row.get("role_mask") or 0) & required_role_bit) == required_role_bit:
                aad = _key_aad(row["org_id"], row["user_id"], row["key_id_label"])
                priv_hex = unwrap_private_key(row["encrypted_ecdsa_privkey"], aad)
                acct = Account.from_key(priv_hex)
                return {
                    "key_id_label": row["key_id_label"],
                    "key_id_hash": row["key_id_hash"],
                    "actor_identity_hash": build_actor_identity_hash(row["user_id"], row["org_id"]),
                    "account": acct,
                    "pqc_public_key_hash": row["pqc_public_key_hash"],
                    "key_version": int(row["key_version"]),
                    "role_mask": int(row["role_mask"]),
                }

    acct = Account.create(extra_entropy=secrets.token_bytes(32))
    suffix = secrets.token_hex(4)
    role_mask = ROLE_APPROVER if required_role_bit == ROLE_APPROVER else ROLE_OPS_WITHOUT_APPROVER
    key_id_label = f"{org_id}:{user_id}:r{role_mask}:v1:{suffix}"
    key_id_hash = canonical_key_id(key_id_label)
    pqc_placeholder_pub_hash = _sha256_prefixed(f"ecdsa-only-python-worker:{acct.address}")
    if db is not None:
        aad = _key_aad(org_id, user_id, key_id_label)
        db.insert(
            "trust_issuer_keys",
            {
                "org_id": org_id,
                "user_id": user_id,
                "key_id_label": key_id_label,
                "key_id_hash": key_id_hash,
                "ecdsa_address": acct.address,
                "encrypted_ecdsa_privkey": wrap_private_key(acct.key.hex(), aad),
                "ml_dsa_65_public_key_b64": "",
                "encrypted_ml_dsa_65_privkey": wrap_private_key("", aad),
                "pqc_public_key_hash": pqc_placeholder_pub_hash,
                "key_version": 1,
                "role_mask": role_mask,
                "status": "active",
            },
        )
    return {
        "key_id_label": key_id_label,
        "key_id_hash": key_id_hash,
        "actor_identity_hash": build_actor_identity_hash(user_id, org_id),
        "account": acct,
        "pqc_public_key_hash": pqc_placeholder_pub_hash,
        "key_version": 1,
        "role_mask": role_mask,
    }


def _sign_register_key_eip712(
    *,
    chain_id: int,
    contract_address: str,
    org_admin_account: Any,
    payload: dict[str, Any],
) -> bytes:
    from eth_account.messages import encode_typed_data

    typed_data = {
        "types": {
            "EIP712Domain": [
                {"name": "name", "type": "string"},
                {"name": "version", "type": "string"},
                {"name": "chainId", "type": "uint256"},
                {"name": "verifyingContract", "type": "address"},
            ],
            "RegisterIssuerKey": [
                {"name": "keyId", "type": "bytes32"},
                {"name": "orgId", "type": "bytes32"},
                {"name": "ecdsaSigner", "type": "address"},
                {"name": "actorIdentityHash", "type": "bytes32"},
                {"name": "pqcPublicKeyHash", "type": "bytes32"},
                {"name": "keyVersion", "type": "uint32"},
                {"name": "roleMask", "type": "uint8"},
                {"name": "expiresAt", "type": "uint64"},
                {"name": "nonce", "type": "uint256"},
                {"name": "deadline", "type": "uint256"},
            ],
        },
        "primaryType": "RegisterIssuerKey",
        "domain": {
            "name": "GrowhazTrustRegistry",
            "version": "2",
            "chainId": chain_id,
            "verifyingContract": contract_address,
        },
        "message": payload,
    }
    signable = encode_typed_data(full_message=typed_data)
    signed = org_admin_account.sign_message(signable)
    return bytes(signed.signature)


def _find_org_admin_signer(db: Any | None, org_id: str) -> dict[str, Any] | None:
    if db is None:
        return None
    from eth_account import Account

    rows = db.select(
        "trust_issuer_keys",
        {
            "org_id": f"eq.{org_id}",
            "status": "eq.active",
            "order": "key_version.desc",
            "limit": "20",
        },
    )
    for row in rows:
        if (int(row.get("role_mask") or 0) & ROLE_ORG_ADMIN) == ROLE_ORG_ADMIN:
            aad = _key_aad(row["org_id"], row["user_id"], row["key_id_label"])
            priv_hex = unwrap_private_key(row["encrypted_ecdsa_privkey"], aad)
            acct = Account.from_key(priv_hex)
            return {
                "key_id_label": row["key_id_label"],
                "key_id_hash": row["key_id_hash"],
                "actor_identity_hash": build_actor_identity_hash(row["user_id"], row["org_id"]),
                "account": acct,
                "pqc_public_key_hash": row["pqc_public_key_hash"],
                "key_version": int(row["key_version"]),
                "role_mask": int(row["role_mask"]),
            }
    return None


def _sign_anchor_eip712(
    *,
    chain_id: int,
    contract_address: str,
    signer_account: Any,
    payload: dict[str, Any],
) -> bytes:
    from eth_account.messages import encode_typed_data

    typed_data = {
        "types": {
            "EIP712Domain": [
                {"name": "name", "type": "string"},
                {"name": "version", "type": "string"},
                {"name": "chainId", "type": "uint256"},
                {"name": "verifyingContract", "type": "address"},
            ],
            "AnchorDocument": [
                {"name": "docId", "type": "bytes32"},
                {"name": "orgId", "type": "bytes32"},
                {"name": "merkleRoot", "type": "bytes32"},
                {"name": "fileHash", "type": "bytes32"},
                {"name": "contentHash", "type": "bytes32"},
                {"name": "storageCommitment", "type": "bytes32"},
                {"name": "totalChunks", "type": "uint32"},
                {"name": "totalTokens", "type": "uint32"},
                {"name": "docTypeHash", "type": "bytes32"},
                {"name": "previousDocId", "type": "bytes32"},
                {"name": "keyId", "type": "bytes32"},
                {"name": "pqcSignatureHash", "type": "bytes32"},
                {"name": "nonce", "type": "uint256"},
                {"name": "deadline", "type": "uint256"},
            ],
        },
        "primaryType": "AnchorDocument",
        "domain": {
            "name": "GrowhazTrustRegistry",
            "version": "2",
            "chainId": chain_id,
            "verifyingContract": contract_address,
        },
        "message": payload,
    }
    signable = encode_typed_data(full_message=typed_data)
    signed = signer_account.sign_message(signable)
    return bytes(signed.signature)


def anchor_document(
    *,
    doc_id: str,
    org_id: str,
    merkle_root: str,
    file_hash: str,
    content_hash: str,
    ipfs_cid: str = "",
    total_chunks: int = 0,
    total_tokens: int = 0,
    doc_type: str = "document",
    actor_user_id: str = "",
    db: Any | None = None,
) -> dict[str, Any]:
    """Anchor a document on Arbitrum One GrowhazTrustRegistry V2 using independent per-issuer EIP-712 keys."""
    cfg = get_chain_config()
    require_onchain = (os.getenv("REQUIRE_ONCHAIN") or "").lower() == "true"

    if not cfg["rpc_url"] or not cfg["private_key"] or not cfg["contract_address"]:
        if require_onchain:
            raise RuntimeError("Blockchain relayer env vars (RPC_URL, PRIVATE_KEY, TRUST_REGISTRY_ADDRESS) are missing")
        return {
            "onchain_status": "unconfigured",
            "tx_hash": "",
            "block_hash": "",
            "block_number": None,
            "explorer_url": "",
            "network": cfg["network"],
            "contract_address": cfg["contract_address"],
            "relayer_address": "",
            "key_id_label": "",
            "signer_address": "",
            "ecdsa_signature": "",
        }

    from web3 import Web3

    w3 = Web3(Web3.HTTPProvider(cfg["rpc_url"], request_kwargs={"timeout": 30}))
    if not w3.is_connected():
        raise RuntimeError(f"Unable to connect to RPC {cfg['rpc_url']}")

    relayer_account = w3.eth.account.from_key(cfg["private_key"])
    contract_addr = Web3.to_checksum_address(cfg["contract_address"])
    contract = w3.eth.contract(address=contract_addr, abi=GROWHAZ_TRUST_V2_ABI)
    _assert_v2_contract(contract)

    eff_org = org_id or "platform"
    eff_user = actor_user_id or "platform-relayer"
    org_admin_signer = _find_org_admin_signer(db, eff_org)
    if org_admin_signer is None:
        org_admin_signer = _get_or_create_issuer_signer(
            db=db,
            org_id=eff_org,
            user_id=eff_user,
            required_role_bit=ROLE_ORG_ADMIN,
        )

    signer = _get_or_create_issuer_signer(
        db=db,
        org_id=eff_org,
        user_id=eff_user,
        required_role_bit=ROLE_ISSUER,
    )

    org_bytes_hex = canonical_org_id(eff_org)
    org_bytes = _bytes32(org_bytes_hex)
    org_info = _with_retry(lambda: contract.functions.getOrganization(org_bytes).call())
    if not org_info[7]:  # exists
        meta_commit = _bytes32(_sha256_prefixed(f"org-meta:{eff_org}"))
        _send_contract_tx(
            w3,
            relayer_account,
            cfg["private_key"],
            contract.functions.registerOrganization(
                org_bytes,
                meta_commit,
                org_admin_signer["account"].address,
                False,
            ),
        )
        org_info = _with_retry(lambda: contract.functions.getOrganization(org_bytes).call())

    key_bytes_hex = signer["key_id_hash"]
    key_bytes = _bytes32(key_bytes_hex)
    key_info = _with_retry(lambda: contract.functions.getIssuerKey(key_bytes).call())
    if not key_info[11]:  # exists
        onchain_admin = str(org_info[2]).lower()
        if onchain_admin == org_admin_signer["account"].address.lower():
            admin_nonce = int(
                _with_retry(
                    lambda: contract.functions.nonces(org_admin_signer["account"].address).call()
                )
            )
            key_deadline = int(time.time()) + 600
            admin_sig = _sign_register_key_eip712(
                chain_id=int(w3.eth.chain_id),
                contract_address=contract_addr,
                org_admin_account=org_admin_signer["account"],
                payload={
                    "keyId": key_bytes,
                    "orgId": org_bytes,
                    "ecdsaSigner": signer["account"].address,
                    "actorIdentityHash": _bytes32(signer["actor_identity_hash"]),
                    "pqcPublicKeyHash": _bytes32(signer["pqc_public_key_hash"]),
                    "keyVersion": int(signer["key_version"]),
                    "roleMask": int(signer["role_mask"]),
                    "expiresAt": 0,
                    "nonce": admin_nonce,
                    "deadline": key_deadline,
                },
            )
            _send_contract_tx(
                w3,
                relayer_account,
                cfg["private_key"],
                contract.functions.registerIssuerKeyBySig(
                    key_bytes,
                    org_bytes,
                    signer["account"].address,
                    _bytes32(signer["actor_identity_hash"]),
                    _bytes32(signer["pqc_public_key_hash"]),
                    int(signer["key_version"]),
                    int(signer["role_mask"]),
                    0,
                    key_deadline,
                    admin_sig,
                ),
            )
        else:
            _send_contract_tx(
                w3,
                relayer_account,
                cfg["private_key"],
                contract.functions.registerIssuerKey(
                    key_bytes,
                    org_bytes,
                    signer["account"].address,
                    _bytes32(signer["actor_identity_hash"]),
                    _bytes32(signer["pqc_public_key_hash"]),
                    int(signer["key_version"]),
                    int(signer["role_mask"]),
                    0,
                ),
            )

    doc_hex = canonical_doc_id(doc_id)
    merkle_hex = to_bytes32_hex(merkle_root, "growhaz:merkle:")
    file_hex = to_bytes32_hex(file_hash, "growhaz:file:")
    content_hex = to_bytes32_hex(content_hash, "growhaz:content:")
    storage_hex = to_bytes32_hex(ipfs_cid, "growhaz:storage:")
    doctype_hex = to_bytes32_hex(doc_type or "document", "growhaz:doctype:")
    pqc_sig_hash_hex = _sha256_prefixed(f"python-ecdsa-anchor:{doc_hex}:{file_hex}:{key_bytes_hex}")

    nonce = int(_with_retry(lambda: contract.functions.nonces(signer["account"].address).call()))
    deadline = int(time.time()) + 600
    chain_id = int(w3.eth.chain_id)

    sig_bytes = _sign_anchor_eip712(
        chain_id=chain_id,
        contract_address=contract_addr,
        signer_account=signer["account"],
        payload={
            "docId": _bytes32(doc_hex),
            "orgId": org_bytes,
            "merkleRoot": _bytes32(merkle_hex),
            "fileHash": _bytes32(file_hex),
            "contentHash": _bytes32(content_hex),
            "storageCommitment": _bytes32(storage_hex),
            "totalChunks": int(total_chunks),
            "totalTokens": int(total_tokens),
            "docTypeHash": _bytes32(doctype_hex),
            "previousDocId": ZERO_BYTES32_BYTES,
            "keyId": key_bytes,
            "pqcSignatureHash": _bytes32(pqc_sig_hash_hex),
            "nonce": nonce,
            "deadline": deadline,
        },
    )

    anchor_tuple = (
        _bytes32(doc_hex),
        org_bytes,
        _bytes32(merkle_hex),
        _bytes32(file_hex),
        _bytes32(content_hex),
        _bytes32(storage_hex),
        int(total_chunks),
        int(total_tokens),
        _bytes32(doctype_hex),
        ZERO_BYTES32_BYTES,
        key_bytes,
        _bytes32(pqc_sig_hash_hex),
        deadline,
    )

    receipt = _send_contract_tx(
        w3,
        relayer_account,
        cfg["private_key"],
        contract.functions.anchorDocument(anchor_tuple, sig_bytes),
    )

    tx_hash = receipt.transactionHash.hex()
    if not tx_hash.startswith("0x"):
        tx_hash = "0x" + tx_hash
    block_hash = receipt.blockHash.hex()
    if not block_hash.startswith("0x"):
        block_hash = "0x" + block_hash

    return {
        "onchain_status": "anchored" if receipt.status == 1 else "reverted",
        "tx_hash": tx_hash,
        "block_hash": block_hash,
        "block_number": int(receipt.blockNumber),
        "explorer_url": f"{cfg['explorer_url'].rstrip('/')}/tx/{tx_hash}",
        "network": cfg["network"],
        "contract_address": cfg["contract_address"],
        "relayer_address": relayer_account.address,
        "key_id_label": signer["key_id_label"],
        "signer_address": signer["account"].address,
        "ecdsa_signature": "0x" + sig_bytes.hex(),
    }


def verify_onchain(
    *,
    doc_id: str = "",
    merkle_root: str = "",
    file_hash: str = "",
    content_hash: str = "",
) -> dict[str, Any]:
    """Read-only live V2 verification against GrowhazTrustRegistry on Arbitrum One."""
    del merkle_root, file_hash, content_hash  # V2 indexes deterministically by canonical docId bytes32
    cfg = get_chain_config()
    if not cfg["rpc_url"] or not cfg["contract_address"]:
        return {"exists": False, "reachable": False, "onchain_status": "unconfigured", "revoked": False, "superseded": False}
    if not doc_id:
        return {"exists": False, "reachable": True, "onchain_status": "not_found", "revoked": False, "superseded": False}

    try:
        from web3 import Web3
    except ImportError:
        return {"exists": False, "reachable": False, "onchain_status": "web3_missing", "revoked": False, "superseded": False}

    w3 = Web3(Web3.HTTPProvider(cfg["rpc_url"], request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        return {"exists": False, "reachable": False, "onchain_status": "rpc_unreachable", "revoked": False, "superseded": False}

    contract = w3.eth.contract(
        address=Web3.to_checksum_address(cfg["contract_address"]),
        abi=GROWHAZ_TRUST_V2_ABI,
    )
    _assert_v2_contract(contract)

    doc_bytes = _bytes32(canonical_doc_id(doc_id))
    record = _with_retry(lambda: contract.functions.getDocument(doc_bytes).call())
    exists = bool(record[20])
    if not exists:
        return {"exists": False, "reachable": True, "onchain_status": "not_found", "revoked": False, "superseded": False}

    status_code = int(record[18])
    status_name = DOCUMENT_STATUS_NAMES.get(status_code, "UNKNOWN")
    superseded_by = "0x" + bytes(record[10]).hex()
    superseded = status_code == 4 or superseded_by != ZERO_BYTES32

    org_info = _with_retry(lambda: contract.functions.getOrganization(record[1]).call())
    org_active = bool(org_info[7] and org_info[3])

    key_info = _with_retry(lambda: contract.functions.getIssuerKey(record[7]).call())
    issuer_key_active = bool(key_info[11] and key_info[7])

    return {
        "exists": True,
        "reachable": True,
        "onchain_status": status_name,
        "status_code": status_code,
        "doc_id": doc_id,
        "org_id": "0x" + bytes(record[1]).hex(),
        "merkle_root": "0x" + bytes(record[2]).hex(),
        "file_hash": "0x" + bytes(record[3]).hex(),
        "content_hash": "0x" + bytes(record[4]).hex(),
        "total_chunks": int(record[14]),
        "total_tokens": int(record[15]),
        "anchored_at": int(record[16]),
        "revoked": status_code == 3,
        "superseded": superseded,
        "superseded_by_doc_id": superseded_by if superseded_by != ZERO_BYTES32 else None,
        "org_active": org_active,
        "issuer_key_active": issuer_key_active,
        "network": cfg["network"],
        "contract_address": cfg["contract_address"],
    }
