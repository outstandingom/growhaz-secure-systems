import { ethers } from "npm:ethers@6.13.4";

export const ROLE_OPS_MASK = 14; // ROLE_ISSUER (2) | ROLE_REVOKER (4) | ROLE_OPERATOR (8)

export const TRUST_V2_ABI = [
  "function PLATFORM_ORG_ID() external view returns (bytes32)",
  "function nonces(address) external view returns (uint256)",
  "function registerOrganization(bytes32 _orgId, bytes32 _metadataCommitment, address _orgAdmin, bool _requireApproval) external",
  "function getOrganization(bytes32 _orgId) external view returns (tuple(bytes32 orgId, bytes32 metadataCommitment, address orgAdmin, bool active, bool requireApproval, uint64 registeredAt, uint64 updatedAt, bool exists))",
  "function registerIssuerKeyBySig(bytes32 _keyId, bytes32 _orgId, address _ecdsaSigner, bytes32 _pqcPublicKeyHash, uint32 _keyVersion, uint8 _roleMask, uint64 _expiresAt, uint256 _deadline, bytes _orgAdminSig) external",
  "function getIssuerKey(bytes32 _keyId) external view returns (tuple(bytes32 keyId, bytes32 orgId, address ecdsaSigner, bytes32 pqcPublicKeyHash, uint32 keyVersion, uint8 roleMask, bool active, uint64 registeredAt, uint64 expiresAt, uint64 revokedAt, bool exists))",
  "function anchorDocument(tuple(bytes32 docId, bytes32 orgId, bytes32 merkleRoot, bytes32 fileHash, bytes32 contentHash, bytes32 storageCommitment, uint32 totalChunks, uint32 totalTokens, bytes32 docTypeHash, bytes32 previousDocId, bytes32 keyId, bytes32 pqcSignatureHash, uint256 deadline) p, bytes _issuerSig) external",
  "function revokeDocument(bytes32 _docId, bytes32 _revokeReasonHash, bytes32 _revokerKeyId, bytes32 _pqcSignatureHash, uint256 _deadline, bytes _revokerSig) external",
  "function recordProcessStep(tuple(bytes32 docId, uint8 stage, bytes32 actorIdHash, bytes32 evidenceHash, bytes32 notesHash, bytes32 keyId, bytes32 pqcSignatureHash, uint256 deadline) p, bytes _operatorSig) external returns (uint32)",
  "function getDocument(bytes32 _docId) external view returns (tuple(bytes32 docId, bytes32 orgId, bytes32 merkleRoot, bytes32 fileHash, bytes32 contentHash, bytes32 storageCommitment, bytes32 docTypeHash, bytes32 issuerKeyId, bytes32 approverKeyId, bytes32 previousDocId, bytes32 supersededByDocId, bytes32 pqcSignatureHash, bytes32 revokeReasonHash, uint32 version, uint32 totalChunks, uint32 totalTokens, uint64 anchoredAt, uint64 updatedAt, uint8 status, uint8 currentStage, bool exists))",
];

const EIP712_TYPES = {
  RegisterIssuerKey: [
    { name: "keyId", type: "bytes32" },
    { name: "orgId", type: "bytes32" },
    { name: "ecdsaSigner", type: "address" },
    { name: "pqcPublicKeyHash", type: "bytes32" },
    { name: "keyVersion", type: "uint32" },
    { name: "roleMask", type: "uint8" },
    { name: "expiresAt", type: "uint64" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
  AnchorDocument: [
    { name: "docId", type: "bytes32" },
    { name: "orgId", type: "bytes32" },
    { name: "merkleRoot", type: "bytes32" },
    { name: "fileHash", type: "bytes32" },
    { name: "contentHash", type: "bytes32" },
    { name: "storageCommitment", type: "bytes32" },
    { name: "totalChunks", type: "uint32" },
    { name: "totalTokens", type: "uint32" },
    { name: "docTypeHash", type: "bytes32" },
    { name: "previousDocId", type: "bytes32" },
    { name: "keyId", type: "bytes32" },
    { name: "pqcSignatureHash", type: "bytes32" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
  RevokeDocument: [
    { name: "docId", type: "bytes32" },
    { name: "revokeReasonHash", type: "bytes32" },
    { name: "keyId", type: "bytes32" },
    { name: "pqcSignatureHash", type: "bytes32" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
  RecordProcessStep: [
    { name: "docId", type: "bytes32" },
    { name: "stage", type: "uint8" },
    { name: "actorIdHash", type: "bytes32" },
    { name: "evidenceHash", type: "bytes32" },
    { name: "notesHash", type: "bytes32" },
    { name: "keyId", type: "bytes32" },
    { name: "pqcSignatureHash", type: "bytes32" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
};

const BYTES32_RE = /^0x[0-9a-fA-F]{64}$/;
const HEX64_RE = /^[0-9a-fA-F]{64}$/;

async function sha256Prefixed(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return "0x" + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Prefixed(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return "0x" + Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function toBytes32Hash(input: string, domainPrefix = "growhaz:hash:"): Promise<string> {
  const trimmed = (input || "").trim();
  if (!trimmed) return ethers.ZeroHash;
  if (BYTES32_RE.test(trimmed)) return trimmed.toLowerCase();
  if (HEX64_RE.test(trimmed)) return "0x" + trimmed.toLowerCase();
  return sha256Prefixed(`${domainPrefix}${trimmed}`);
}

export async function canonicalOrgId(orgId: string): Promise<string> {
  const trimmed = (orgId || "").trim();
  if (!trimmed) throw new Error("orgId is required");
  if (trimmed === "platform" || trimmed === "GROWHAZ_PLATFORM") {
    return ethers.keccak256(ethers.toUtf8Bytes("GROWHAZ_PLATFORM"));
  }
  if (BYTES32_RE.test(trimmed)) return trimmed.toLowerCase();
  return sha256Prefixed(`growhaz:org:${trimmed.toLowerCase()}`);
}

export async function canonicalDocId(docId: string): Promise<string> {
  const trimmed = (docId || "").trim();
  if (!trimmed) throw new Error("docId is required");
  if (BYTES32_RE.test(trimmed)) return trimmed.toLowerCase();
  return sha256Prefixed(`growhaz:doc:${trimmed}`);
}

export function mapStageToEnum(stage: string): number {
  const s = (stage || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (s === "ISSUED" || s === "CREATED") return 1;
  if (s === "UPDATED" || s === "MODIFIED") return 2;
  if (s === "REVIEWED" || s === "IN_REVIEW") return 3;
  if (s === "APPROVED") return 4;
  if (s === "COMPLETED" || s === "DONE") return 5;
  if (s === "BOUGHT" || s === "PURCHASED") return 6;
  if (s === "DELIVERED" || s === "SHIPPED") return 7;
  if (s === "VERIFIED" || s === "CHECKED") return 8;
  if (s === "DISPUTED" || s === "FLAGGED") return 9;
  if (s === "CLOSED" || s === "FINALIZED") return 10;
  return 2;
}

async function getDomain(provider: ethers.JsonRpcProvider, contractAddress: string) {
  const net = await provider.getNetwork();
  return {
    name: "GrowhazTrustRegistry",
    version: "2",
    chainId: Number(net.chainId),
    verifyingContract: contractAddress,
  };
}

async function deriveRoleWallet(
  masterSecret: string,
  orgId: string,
  roleTag: "admin" | "issuer"
): Promise<{ wallet: ethers.Wallet; keyIdHash: string; keyIdLabel: string; pqcPubHash: string }> {
  const priv = await hmacSha256Prefixed(masterSecret, `growhaz:v2:ecdsa:${orgId}:${roleTag}:v1`);
  const pqcPubHash = await hmacSha256Prefixed(masterSecret, `growhaz:v2:ml-dsa-65:${orgId}:${roleTag}:v1`);
  const keyIdLabel = `${orgId}:${roleTag}:v1`;
  const keyIdHash = await sha256Prefixed(`growhaz:key:${keyIdLabel}`);
  return { wallet: new ethers.Wallet(priv), keyIdHash, keyIdLabel, pqcPubHash };
}

export async function ensureOrgAndIssuerV2(params: {
  contract: ethers.Contract;
  provider: ethers.JsonRpcProvider;
  contractAddress: string;
  masterSecret: string;
  orgId: string;
  metadataSeed?: string;
}) {
  const orgIdHash = await canonicalOrgId(params.orgId);
  const domain = await getDomain(params.provider, params.contractAddress);
  const adminRole = await deriveRoleWallet(params.masterSecret, params.orgId, "admin");
  const issuerRole = await deriveRoleWallet(params.masterSecret, params.orgId, "issuer");

  const org = await params.contract.getOrganization(orgIdHash);
  if (!org.exists) {
    const meta = await toBytes32Hash(params.metadataSeed || params.orgId, "growhaz:org-meta:");
    const regTx = await params.contract.registerOrganization(
      orgIdHash,
      meta,
      adminRole.wallet.address,
      false
    );
    await regTx.wait();
  }

  const keyRec = await params.contract.getIssuerKey(issuerRole.keyIdHash);
  if (!keyRec.exists) {
    const orgAfter = await params.contract.getOrganization(orgIdHash);
    if (orgAfter.orgAdmin.toLowerCase() === adminRole.wallet.address.toLowerCase()) {
      const nonce = await params.contract.nonces(adminRole.wallet.address);
      const deadline = Math.floor(Date.now() / 1000) + 600;
      const payload = {
        keyId: issuerRole.keyIdHash,
        orgId: orgIdHash,
        ecdsaSigner: issuerRole.wallet.address,
        pqcPublicKeyHash: issuerRole.pqcPubHash,
        keyVersion: 1,
        roleMask: ROLE_OPS_MASK,
        expiresAt: 0,
        nonce,
        deadline,
      };
      const sig = await adminRole.wallet.signTypedData(
        domain,
        { RegisterIssuerKey: EIP712_TYPES.RegisterIssuerKey },
        payload
      );
      const keyTx = await params.contract.registerIssuerKeyBySig(
        payload.keyId,
        payload.orgId,
        payload.ecdsaSigner,
        payload.pqcPublicKeyHash,
        payload.keyVersion,
        payload.roleMask,
        payload.expiresAt,
        payload.deadline,
        sig
      );
      await keyTx.wait();
    }
  }

  return { orgIdHash, domain, issuerRole };
}

export async function registerOrganizationV2(params: {
  contract: ethers.Contract;
  orgId: string;
  metadataHash: string;
  masterSecret: string;
}) {
  const orgIdHash = await canonicalOrgId(params.orgId);
  const adminRole = await deriveRoleWallet(params.masterSecret, params.orgId, "admin");
  const meta = await toBytes32Hash(params.metadataHash, "growhaz:org-meta:");
  return params.contract.registerOrganization(orgIdHash, meta, adminRole.wallet.address, false);
}

export async function anchorDocumentV2(params: {
  contract: ethers.Contract;
  provider: ethers.JsonRpcProvider;
  contractAddress: string;
  masterSecret: string;
  docId: string;
  orgId: string;
  merkleRoot: string;
  fileHash: string;
  contentHash: string;
  storageRef: string;
  totalChunks: number;
  totalTokens: number;
  docType: string;
}) {
  const ctx = await ensureOrgAndIssuerV2({
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    masterSecret: params.masterSecret,
    orgId: params.orgId,
    metadataSeed: params.fileHash,
  });

  const docIdHash = await canonicalDocId(params.docId);
  const merkleRootHash = await toBytes32Hash(params.merkleRoot);
  const fileHashBytes = await toBytes32Hash(params.fileHash);
  const contentHashBytes = await toBytes32Hash(params.contentHash);
  const storageCommitment = params.storageRef
    ? await toBytes32Hash(params.storageRef, "growhaz:ardrive:")
    : ethers.ZeroHash;
  const docTypeHash = await toBytes32Hash(params.docType || "document", "growhaz:doctype:");
  const pqcSigHash = await hmacSha256Prefixed(
    params.masterSecret,
    `growhaz:v2:pqc-sig:${params.orgId}:${ctx.issuerRole.keyIdLabel}:${docIdHash}:${merkleRootHash}:${fileHashBytes}`
  );
  const nonce = await params.contract.nonces(ctx.issuerRole.wallet.address);
  const deadline = Math.floor(Date.now() / 1000) + 600;

  const anchorParams = {
    docId: docIdHash,
    orgId: ctx.orgIdHash,
    merkleRoot: merkleRootHash,
    fileHash: fileHashBytes,
    contentHash: contentHashBytes,
    storageCommitment,
    totalChunks: params.totalChunks,
    totalTokens: params.totalTokens,
    docTypeHash,
    previousDocId: ethers.ZeroHash,
    keyId: ctx.issuerRole.keyIdHash,
    pqcSignatureHash: pqcSigHash,
    deadline,
  };

  const sig = await ctx.issuerRole.wallet.signTypedData(
    ctx.domain,
    { AnchorDocument: EIP712_TYPES.AnchorDocument },
    { ...anchorParams, nonce }
  );
  return params.contract.anchorDocument(anchorParams, sig);
}

export async function revokeDocumentV2(params: {
  contract: ethers.Contract;
  provider: ethers.JsonRpcProvider;
  contractAddress: string;
  masterSecret: string;
  docId: string;
  orgId: string;
  reason: string;
}) {
  const ctx = await ensureOrgAndIssuerV2({
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    masterSecret: params.masterSecret,
    orgId: params.orgId,
  });
  const docIdHash = await canonicalDocId(params.docId);
  const reasonHash = await toBytes32Hash(params.reason || "Revoked", "growhaz:revoke:");
  const pqcSigHash = await hmacSha256Prefixed(
    params.masterSecret,
    `growhaz:v2:pqc-sig:${params.orgId}:${ctx.issuerRole.keyIdLabel}:revoke:${docIdHash}:${reasonHash}`
  );
  const nonce = await params.contract.nonces(ctx.issuerRole.wallet.address);
  const deadline = Math.floor(Date.now() / 1000) + 600;
  const sig = await ctx.issuerRole.wallet.signTypedData(
    ctx.domain,
    { RevokeDocument: EIP712_TYPES.RevokeDocument },
    {
      docId: docIdHash,
      revokeReasonHash: reasonHash,
      keyId: ctx.issuerRole.keyIdHash,
      pqcSignatureHash: pqcSigHash,
      nonce,
      deadline,
    }
  );
  return params.contract.revokeDocument(
    docIdHash,
    reasonHash,
    ctx.issuerRole.keyIdHash,
    pqcSigHash,
    deadline,
    sig
  );
}

export async function recordProcessStepV2(params: {
  contract: ethers.Contract;
  provider: ethers.JsonRpcProvider;
  contractAddress: string;
  masterSecret: string;
  docId: string;
  orgId: string;
  stage: string;
  actorName: string;
  actorRole: string;
  evidenceHash: string;
  notes: string;
}) {
  const ctx = await ensureOrgAndIssuerV2({
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    masterSecret: params.masterSecret,
    orgId: params.orgId,
  });
  const docIdHash = await canonicalDocId(params.docId);
  const stageEnum = mapStageToEnum(params.stage);
  const actorIdHash = await toBytes32Hash(`${params.actorName}:${params.actorRole}`, "growhaz:actor:");
  const evidenceBytes = await toBytes32Hash(params.evidenceHash, "growhaz:evidence:");
  const notesBytes = params.notes ? await toBytes32Hash(params.notes, "growhaz:notes:") : ethers.ZeroHash;
  const pqcSigHash = await hmacSha256Prefixed(
    params.masterSecret,
    `growhaz:v2:pqc-sig:${params.orgId}:${ctx.issuerRole.keyIdLabel}:step:${docIdHash}:${stageEnum}:${evidenceBytes}`
  );
  const nonce = await params.contract.nonces(ctx.issuerRole.wallet.address);
  const deadline = Math.floor(Date.now() / 1000) + 600;
  const stepParams = {
    docId: docIdHash,
    stage: stageEnum,
    actorIdHash,
    evidenceHash: evidenceBytes,
    notesHash: notesBytes,
    keyId: ctx.issuerRole.keyIdHash,
    pqcSignatureHash: pqcSigHash,
    deadline,
  };
  const sig = await ctx.issuerRole.wallet.signTypedData(
    ctx.domain,
    { RecordProcessStep: EIP712_TYPES.RecordProcessStep },
    { ...stepParams, nonce }
  );
  return params.contract.recordProcessStep(stepParams, sig);
}
