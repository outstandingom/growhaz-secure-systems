"""Arbitrum One / EVM backend relayer and read-only verifier for GrowhazTrustRegistry."""

from __future__ import annotations

import os
from typing import Any


GROWHAZ_TRUST_REGISTRY_ABI = [
    {
        "inputs": [
            {"internalType": "string", "name": "_orgId", "type": "string"},
            {"internalType": "string", "name": "_orgName", "type": "string"},
            {"internalType": "string", "name": "_orgType", "type": "string"},
            {"internalType": "string", "name": "_metadataHash", "type": "string"},
        ],
        "name": "registerOrganization",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [
            {"internalType": "string", "name": "_docId", "type": "string"},
            {"internalType": "string", "name": "_orgId", "type": "string"},
            {"internalType": "string", "name": "_merkleRoot", "type": "string"},
            {"internalType": "string", "name": "_fileHash", "type": "string"},
            {"internalType": "string", "name": "_contentHash", "type": "string"},
            {"internalType": "string", "name": "_ipfsCid", "type": "string"},
            {"internalType": "uint256", "name": "_totalChunks", "type": "uint256"},
            {"internalType": "uint256", "name": "_totalTokens", "type": "uint256"},
            {"internalType": "string", "name": "_docType", "type": "string"},
        ],
        "name": "anchorDocument",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "_docId", "type": "string"}],
        "name": "getDocument",
        "outputs": [
            {"internalType": "string", "name": "orgId", "type": "string"},
            {"internalType": "string", "name": "merkleRoot", "type": "string"},
            {"internalType": "string", "name": "fileHash", "type": "string"},
            {"internalType": "string", "name": "contentHash", "type": "string"},
            {"internalType": "string", "name": "ipfsCid", "type": "string"},
            {"internalType": "uint256", "name": "totalChunks", "type": "uint256"},
            {"internalType": "uint256", "name": "totalTokens", "type": "uint256"},
            {"internalType": "string", "name": "docType", "type": "string"},
            {"internalType": "uint256", "name": "anchoredAt", "type": "uint256"},
            {"internalType": "address", "name": "relayer", "type": "address"},
            {"internalType": "bool", "name": "revoked", "type": "bool"},
            {"internalType": "string", "name": "revokeReason", "type": "string"},
            {"internalType": "bool", "name": "exists", "type": "bool"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "_merkleRoot", "type": "string"}],
        "name": "lookupByMerkleRoot",
        "outputs": [{"internalType": "string", "name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "_fileHash", "type": "string"}],
        "name": "lookupByFileHash",
        "outputs": [{"internalType": "string", "name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"internalType": "string", "name": "_contentHash", "type": "string"}],
        "name": "lookupByContentHash",
        "outputs": [{"internalType": "string", "name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
]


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
) -> dict[str, Any]:
    """Anchor a document on Arbitrum One using the backend platform relayer wallet."""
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
        }

    from web3 import Web3

    w3 = Web3(Web3.HTTPProvider(cfg["rpc_url"], request_kwargs={"timeout": 30}))
    if not w3.is_connected():
        raise RuntimeError(f"Unable to connect to RPC {cfg['rpc_url']}")

    account = w3.eth.account.from_key(cfg["private_key"])
    contract = w3.eth.contract(
        address=Web3.to_checksum_address(cfg["contract_address"]),
        abi=GROWHAZ_TRUST_REGISTRY_ABI,
    )

    fn = contract.functions.anchorDocument(
        doc_id,
        org_id or "platform",
        merkle_root,
        file_hash,
        content_hash,
        ipfs_cid or "",
        int(total_chunks),
        int(total_tokens),
        doc_type or "document",
    )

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
    signed = w3.eth.account.sign_transaction(tx, private_key=cfg["private_key"])
    tx_hash_bytes = w3.eth.send_raw_transaction(signed.raw_transaction)
    receipt = w3.eth.wait_for_transaction_receipt(tx_hash_bytes, timeout=180)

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
        "relayer_address": account.address,
    }


def verify_onchain(
    *,
    doc_id: str = "",
    merkle_root: str = "",
    file_hash: str = "",
    content_hash: str = "",
) -> dict[str, Any]:
    """Read-only verification against GrowhazTrustRegistry on Arbitrum One."""
    cfg = get_chain_config()
    if not cfg["rpc_url"] or not cfg["contract_address"]:
        return {"exists": False, "onchain_status": "unconfigured", "revoked": False}

    try:
        from web3 import Web3
    except ImportError:
        return {"exists": False, "onchain_status": "web3_missing", "revoked": False}

    w3 = Web3(Web3.HTTPProvider(cfg["rpc_url"], request_kwargs={"timeout": 20}))
    if not w3.is_connected():
        return {"exists": False, "onchain_status": "rpc_unreachable", "revoked": False}

    contract = w3.eth.contract(
        address=Web3.to_checksum_address(cfg["contract_address"]),
        abi=GROWHAZ_TRUST_REGISTRY_ABI,
    )

    lookup_id = doc_id
    if not lookup_id and merkle_root:
        lookup_id = contract.functions.lookupByMerkleRoot(merkle_root).call()
    if not lookup_id and file_hash:
        lookup_id = contract.functions.lookupByFileHash(file_hash).call()
    if not lookup_id and content_hash:
        lookup_id = contract.functions.lookupByContentHash(content_hash).call()

    if not lookup_id:
        return {"exists": False, "onchain_status": "not_found", "revoked": False}

    record = contract.functions.getDocument(lookup_id).call()
    exists = bool(record[12])
    if not exists:
        return {"exists": False, "onchain_status": "not_found", "revoked": False}

    return {
        "exists": True,
        "onchain_status": "revoked" if record[10] else "anchored",
        "doc_id": lookup_id,
        "org_id": record[0],
        "merkle_root": record[1],
        "file_hash": record[2],
        "content_hash": record[3],
        "ipfs_cid": record[4],
        "total_chunks": int(record[5]),
        "total_tokens": int(record[6]),
        "doc_type": record[7],
        "anchored_at": int(record[8]),
        "relayer": record[9],
        "revoked": bool(record[10]),
        "revoke_reason": record[11],
        "network": cfg["network"],
        "contract_address": cfg["contract_address"],
    }
