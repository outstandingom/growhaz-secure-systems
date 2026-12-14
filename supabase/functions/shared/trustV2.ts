import { ethers } from "npm:ethers@6.13.4";
import { ml_dsa65 } from "npm:@noble/post-quantum@0.8.0/ml-dsa.js";

export const ROLE_ORG_ADMIN = 1;
export const ROLE_ISSUER = 2;
export const ROLE_REVOKER = 4;
export const ROLE_OPERATOR = 8;
export const ROLE_APPROVER = 16;
export const ROLE_OPS_MASK = ROLE_ISSUER | ROLE_REVOKER | ROLE_OPERATOR; // 14

export const TRUST_V2_ABI = [
  "function PLATFORM_ORG_ID() external view returns (bytes32)",
  "function domainSeparator() external view returns (bytes32)",
  "function nonces(address) external view returns (uint256)",
  "function registerOrganization(bytes32 _orgId, bytes32 _metadataCommitment, address _orgAdmin, bool _requireApproval) external",
  "function setOrganizationStatus(bytes32 _orgId, bool _active) external",
  "function getOrganization(bytes32 _orgId) external view returns (tuple(bytes32 orgId, bytes32 metadataCommitment, address orgAdmin, bool active, bool requireApproval, uint64 registeredAt, uint64 updatedAt, bool exists))",
  "function registerIssuerKey(bytes32 _keyId, bytes32 _orgId, address _ecdsaSigner, bytes32 _actorIdentityHash, bytes32 _pqcPublicKeyHash, uint32 _keyVersion, uint8 _roleMask, uint64 _expiresAt) external",
  "function registerIssuerKeyBySig(bytes32 _keyId, bytes32 _orgId, address _ecdsaSigner, bytes32 _actorIdentityHash, bytes32 _pqcPublicKeyHash, uint32 _keyVersion, uint8 _roleMask, uint64 _expiresAt, uint256 _deadline, bytes _orgAdminSig) external",
  "function revokeIssuerKeyBySig(bytes32 _keyId, bytes32 _orgId, uint256 _deadline, bytes _orgAdminSig) external",
  "function getIssuerKey(bytes32 _keyId) external view returns (tuple(bytes32 keyId, bytes32 orgId, address ecdsaSigner, bytes32 actorIdentityHash, bytes32 pqcPublicKeyHash, uint32 keyVersion, uint8 roleMask, bool active, uint64 registeredAt, uint64 expiresAt, uint64 revokedAt, bool exists))",
  "function anchorDocument(tuple(bytes32 docId, bytes32 orgId, bytes32 merkleRoot, bytes32 fileHash, bytes32 contentHash, bytes32 storageCommitment, uint32 totalChunks, uint32 totalTokens, bytes32 docTypeHash, bytes32 previousDocId, bytes32 keyId, bytes32 pqcSignatureHash, uint256 deadline) p, bytes _issuerSig) external",
  "function approveDocument(bytes32 _docId, bytes32 _approverKeyId, bytes32 _pqcSignatureHash, uint256 _deadline, bytes _approverSig) external",
  "function revokeDocument(bytes32 _docId, bytes32 _revokeReasonHash, bytes32 _revokerKeyId, bytes32 _pqcSignatureHash, uint256 _deadline, bytes _revokerSig) external",
  "function recordProcessStep(tuple(bytes32 docId, uint8 stage, bytes32 actorIdHash, bytes32 evidenceHash, bytes32 notesHash, bytes32 keyId, bytes32 pqcSignatureHash, uint256 deadline) p, bytes _operatorSig) external returns (uint32)",
  "function getDocument(bytes32 _docId) external view returns (tuple(bytes32 docId, bytes32 orgId, bytes32 merkleRoot, bytes32 fileHash, bytes32 contentHash, bytes32 storageCommitment, bytes32 docTypeHash, bytes32 issuerKeyId, bytes32 approverKeyId, bytes32 previousDocId, bytes32 supersededByDocId, bytes32 pqcSignatureHash, bytes32 revokeReasonHash, uint32 version, uint32 totalChunks, uint32 totalTokens, uint64 anchoredAt, uint64 updatedAt, uint8 status, uint8 currentStage, bool exists))",
  "function verifyMerkleProof(bytes32 _docId, bytes32 _leaf, bytes32[] _proof, uint256 _leafIndex, uint256 _expectedTreeDepth) external view returns (bool)",
  "function verifyHistoricalMerkleProof(bytes32 _docId, bytes32 _leaf, bytes32[] _proof, uint256 _leafIndex, uint256 _expectedTreeDepth) external view returns (bool matchesRoot, uint8 currentStatus, bytes32 supersededByDocId)",
];

const EIP712_TYPES = {
  RegisterIssuerKey: [
    { name: "keyId", type: "bytes32" },
    { name: "orgId", type: "bytes32" },
    { name: "ecdsaSigner", type: "address" },
    { name: "actorIdentityHash", type: "bytes32" },
    { name: "pqcPublicKeyHash", type: "bytes32" },
    { name: "keyVersion", type: "uint32" },
    { name: "roleMask", type: "uint8" },
    { name: "expiresAt", type: "uint64" },
    { name: "nonce", type: "uint256" },
    { name: "deadline", type: "uint256" },
  ],
  RevokeIssuerKey: [
    { name: "keyId", type: "bytes32" },
    { name: "orgId", type: "bytes32" },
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
  ApproveDocument: [
    { name: "docId", type: "bytes32" },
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

function bytesToB64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function b64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sha256Prefixed(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return (
    "0x" +
    Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  );
}

async function sha256BytesPrefixed(bytes: Uint8Array): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return (
    "0x" +
    Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("")
  );
}

async function getKmsAesKey(kmsSecret?: string): Promise<CryptoKey> {
  const secret = (
    kmsSecret ||
    Deno.env.get("KMS_ENCRYPTION_KEY") ||
    Deno.env.get("ISSUER_KEY_WRAP_SECRET") ||
    ""
  ).trim();
  if (!secret) {
    throw new Error("KMS_ENCRYPTION_KEY is required to wrap/unwrap independent issuer keys");
  }
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

function keyAad(orgId: string, userId: string, keyIdLabel: string): string {
  return `growhaz:issuer-key:v2:${orgId}:${userId}:${keyIdLabel}`;
}

async function wrapSecret(plaintext: string, aad: string, kmsSecret?: string): Promise<string> {
  const aesKey = await getKmsAesKey(kmsSecret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) },
      aesKey,
      new TextEncoder().encode(plaintext)
    )
  );
  // SubtleCrypto appends the 16-byte GCM auth tag at the end of ciphertext
  const tag = encrypted.slice(encrypted.length - 16);
  const ct = encrypted.slice(0, encrypted.length - 16);
  return JSON.stringify({
    v: 1,
    alg: "AES-256-GCM",
    iv: bytesToB64(iv),
    tag: bytesToB64(tag),
    ct: bytesToB64(ct),
  });
}

async function unwrapSecret(wrappedJson: string, aad: string, kmsSecret?: string): Promise<string> {
  const env = JSON.parse(wrappedJson);
  if (env?.v !== 1 || env?.alg !== "AES-256-GCM") {
    throw new Error("Unsupported wrapped key format");
  }
  const aesKey = await getKmsAesKey(kmsSecret);
  const iv = b64ToBytes(env.iv);
  const tag = b64ToBytes(env.tag);
  const ct = b64ToBytes(env.ct);
  const combined = new Uint8Array(ct.length + tag.length);
  combined.set(ct, 0);
  combined.set(tag, ct.length);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(aad) },
    aesKey,
    combined
  );
  return new TextDecoder().decode(decrypted);
}

export async function toBytes32Hash(
  input: string,
  domainPrefix = "growhaz:hash:"
): Promise<string> {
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
  return toBytes32Hash(trimmed, "growhaz:org:");
}

export async function canonicalDocId(docId: string): Promise<string> {
  const trimmed = (docId || "").trim();
  if (!trimmed) throw new Error("docId is required");
  return toBytes32Hash(trimmed, "growhaz:doc:");
}

export async function canonicalKeyId(keyLabel: string): Promise<string> {
  return sha256Prefixed(`growhaz:key:${keyLabel}`);
}

export async function buildActorIdentityHash(userId: string, orgId: string): Promise<string> {
  return sha256Prefixed(
    `growhaz:actor-identity:${orgId.trim().toLowerCase()}:${userId.trim().toLowerCase()}`
  );
}

export async function signMlDsa65(canonicalMessage: string, mlDsaSecretB64: string) {
  const msgBytes = new TextEncoder().encode(canonicalMessage);
  const sigBytes = ml_dsa65.sign(msgBytes, b64ToBytes(mlDsaSecretB64));
  return {
    algorithm: "ML-DSA-65" as const,
    signatureB64: bytesToB64(sigBytes),
    signatureHash: await sha256BytesPrefixed(sigBytes),
  };
}

export function verifyMlDsa65(
  canonicalMessage: string,
  signatureB64: string,
  mlDsaPublicKeyB64: string
): boolean {
  try {
    const msgBytes = new TextEncoder().encode(canonicalMessage);
    return ml_dsa65.verify(
      b64ToBytes(signatureB64),
      msgBytes,
      b64ToBytes(mlDsaPublicKeyB64)
    );
  } catch {
    return false;
  }
}

export interface IndependentIssuerKey {
  orgId: string;
  userId: string;
  keyIdLabel: string;
  keyIdHash: string;
  actorIdentityHash: string;
  wallet: ethers.Wallet;
  mlDsaPublicKeyB64: string;
  mlDsaSecretKeyB64: string;
  pqcPublicKeyHash: string;
  keyVersion: number;
  roleMask: number;
}

export async function createIndependentIssuerKey(params: {
  adminClient: any;
  orgId: string;
  userId: string;
  roleMask: number;
  keyVersion?: number;
  kmsSecret?: string;
}): Promise<IndependentIssuerKey> {
  const wallet = new ethers.Wallet(ethers.Wallet.createRandom().privateKey);
  const mlDsaSeed = crypto.getRandomValues(new Uint8Array(32));
  const kp = ml_dsa65.keygen(mlDsaSeed);
  const mlDsaPublicKeyB64 = bytesToB64(kp.publicKey);
  const mlDsaSecretKeyB64 = bytesToB64(kp.secretKey);
  const pqcPublicKeyHash = await sha256BytesPrefixed(kp.publicKey);
  const keyVersion = params.keyVersion ?? 1;
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const keyIdLabel = `${params.orgId}:${params.userId}:r${params.roleMask}:v${keyVersion}:${suffix}`;
  const keyIdHash = await canonicalKeyId(keyIdLabel);
  const actorIdentityHash = await buildActorIdentityHash(params.userId, params.orgId);

  const aad = keyAad(params.orgId, params.userId, keyIdLabel);
  const encryptedEcdsa = await wrapSecret(wallet.privateKey, aad, params.kmsSecret);
  const encryptedMlDsa = await wrapSecret(mlDsaSecretKeyB64, aad, params.kmsSecret);

  const { error } = await params.adminClient.from("trust_issuer_keys").insert({
    org_id: params.orgId,
    user_id: params.userId,
    key_id_label: keyIdLabel,
    key_id_hash: keyIdHash,
    ecdsa_address: wallet.address,
    encrypted_ecdsa_privkey: encryptedEcdsa,
    ml_dsa_65_public_key_b64: mlDsaPublicKeyB64,
    encrypted_ml_dsa_65_privkey: encryptedMlDsa,
    pqc_public_key_hash: pqcPublicKeyHash,
    key_version: keyVersion,
    role_mask: params.roleMask,
    status: "active",
  });
  if (error) {
    throw new Error(`Failed to persist independent issuer key: ${error.message}`);
  }

  return {
    orgId: params.orgId,
    userId: params.userId,
    keyIdLabel,
    keyIdHash,
    actorIdentityHash,
    wallet,
    mlDsaPublicKeyB64,
    mlDsaSecretKeyB64,
    pqcPublicKeyHash,
    keyVersion,
    roleMask: params.roleMask,
  };
}

export async function getOrCreateIndependentIssuerKey(params: {
  adminClient: any;
  orgId: string;
  userId: string;
  requiredRoleBit: number;
  kmsSecret?: string;
}): Promise<IndependentIssuerKey> {
  const { data: rows } = await params.adminClient
    .from("trust_issuer_keys")
    .select("*")
    .eq("org_id", params.orgId)
    .eq("user_id", params.userId)
    .eq("status", "active")
    .order("key_version", { ascending: false })
    .limit(10);

  const match = (rows || []).find(
    (r: any) =>
      (Number(r.role_mask) & params.requiredRoleBit) === params.requiredRoleBit &&
      (!r.expires_at || new Date(r.expires_at).getTime() > Date.now())
  );

  if (match) {
    const aad = keyAad(match.org_id, match.user_id, match.key_id_label);
    const privHex = await unwrapSecret(match.encrypted_ecdsa_privkey, aad, params.kmsSecret);
    const mlDsaSk = await unwrapSecret(match.encrypted_ml_dsa_65_privkey, aad, params.kmsSecret);
    return {
      orgId: match.org_id,
      userId: match.user_id,
      keyIdLabel: match.key_id_label,
      keyIdHash: match.key_id_hash,
      actorIdentityHash: await buildActorIdentityHash(match.user_id, match.org_id),
      wallet: new ethers.Wallet(privHex),
      mlDsaPublicKeyB64: match.ml_dsa_65_public_key_b64,
      mlDsaSecretKeyB64: mlDsaSk,
      pqcPublicKeyHash: match.pqc_public_key_hash,
      keyVersion: Number(match.key_version),
      roleMask: Number(match.role_mask),
    };
  }

  const defaultMask =
    params.requiredRoleBit === ROLE_ORG_ADMIN
      ? ROLE_ORG_ADMIN | ROLE_OPS_MASK
      : params.requiredRoleBit === ROLE_APPROVER
      ? ROLE_APPROVER
      : ROLE_OPS_MASK;
  return createIndependentIssuerKey({
    adminClient: params.adminClient,
    orgId: params.orgId,
    userId: params.userId,
    roleMask: defaultMask,
    keyVersion: 1,
    kmsSecret: params.kmsSecret,
  });
}

async function getDomain(provider: ethers.Provider, contractAddress: string) {
  const net = await provider.getNetwork();
  return {
    name: "GrowhazTrustRegistry",
    version: "2",
    chainId: Number(net.chainId),
    verifyingContract: contractAddress,
  };
}

export async function ensureOrgAndKeyV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  provider: ethers.Provider;
  contractAddress: string;
  orgId: string;
  actorUserId: string;
  requiredRoleBit: number;
  kmsSecret?: string;
  requireApproval?: boolean;
}) {
  const orgBytes = await canonicalOrgId(params.orgId);

  const adminKey = await getOrCreateIndependentIssuerKey({
    adminClient: params.adminClient,
    orgId: params.orgId,
    userId: params.actorUserId,
    requiredRoleBit: ROLE_ORG_ADMIN,
    kmsSecret: params.kmsSecret,
  }).catch(() =>
    createIndependentIssuerKey({
      adminClient: params.adminClient,
      orgId: params.orgId,
      userId: params.actorUserId,
      roleMask: ROLE_ORG_ADMIN | ROLE_OPS_MASK,
      kmsSecret: params.kmsSecret,
    })
  );

  // Use a separate active admin key record if needed
  const { data: adminRows } = await params.adminClient
    .from("trust_issuer_keys")
    .select("*")
    .eq("org_id", params.orgId)
    .eq("status", "active")
    .order("key_version", { ascending: false })
    .limit(20);

  let orgAdminKey: IndependentIssuerKey = adminKey;
  const adminRow = (adminRows || []).find(
    (r: any) => (Number(r.role_mask) & ROLE_ORG_ADMIN) === ROLE_ORG_ADMIN
  );
  if (adminRow) {
    const aad = keyAad(adminRow.org_id, adminRow.user_id, adminRow.key_id_label);
    const privHex = await unwrapSecret(adminRow.encrypted_ecdsa_privkey, aad, params.kmsSecret);
    const mlDsaSk = await unwrapSecret(adminRow.encrypted_ml_dsa_65_privkey, aad, params.kmsSecret);
    orgAdminKey = {
      orgId: adminRow.org_id,
      userId: adminRow.user_id,
      keyIdLabel: adminRow.key_id_label,
      keyIdHash: adminRow.key_id_hash,
      actorIdentityHash: await buildActorIdentityHash(adminRow.user_id, adminRow.org_id),
      wallet: new ethers.Wallet(privHex),
      mlDsaPublicKeyB64: adminRow.ml_dsa_65_public_key_b64,
      mlDsaSecretKeyB64: mlDsaSk,
      pqcPublicKeyHash: adminRow.pqc_public_key_hash,
      keyVersion: Number(adminRow.key_version),
      roleMask: Number(adminRow.role_mask),
    };
  }

  const orgInfo = await params.contract.getOrganization(orgBytes);
  if (!orgInfo.exists) {
    const tx = await params.contract.registerOrganization(
      orgBytes,
      await sha256Prefixed(`org-meta:${params.orgId}`),
      orgAdminKey.wallet.address,
      Boolean(params.requireApproval)
    );
    await tx.wait();
  }

  const opKey = await getOrCreateIndependentIssuerKey({
    adminClient: params.adminClient,
    orgId: params.orgId,
    userId: params.actorUserId,
    requiredRoleBit: params.requiredRoleBit,
    kmsSecret: params.kmsSecret,
  });

  const existingKey = await params.contract.getIssuerKey(opKey.keyIdHash);
  if (!existingKey.exists) {
    const orgNow = await params.contract.getOrganization(orgBytes);
    const onChainAdminAddr = String(orgNow.orgAdmin);

    if (onChainAdminAddr.toLowerCase() === orgAdminKey.wallet.address.toLowerCase()) {
      const nonce = BigInt(await params.contract.nonces(orgAdminKey.wallet.address));
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
      const domain = await getDomain(params.provider, params.contractAddress);
      const sig = await orgAdminKey.wallet.signTypedData(
        domain,
        { RegisterIssuerKey: EIP712_TYPES.RegisterIssuerKey },
        {
          keyId: opKey.keyIdHash,
          orgId: orgBytes,
          ecdsaSigner: opKey.wallet.address,
          actorIdentityHash: opKey.actorIdentityHash,
          pqcPublicKeyHash: opKey.pqcPublicKeyHash,
          keyVersion: opKey.keyVersion,
          roleMask: opKey.roleMask,
          expiresAt: 0n,
          nonce,
          deadline,
        }
      );
      const tx = await params.contract.registerIssuerKeyBySig(
        opKey.keyIdHash,
        orgBytes,
        opKey.wallet.address,
        opKey.actorIdentityHash,
        opKey.pqcPublicKeyHash,
        opKey.keyVersion,
        opKey.roleMask,
        0,
        deadline,
        sig
      );
      await tx.wait();
    } else {
      // Fallback: relayer owner registers the operational key directly
      const tx = await params.contract.registerIssuerKey(
        opKey.keyIdHash,
        orgBytes,
        opKey.wallet.address,
        opKey.actorIdentityHash,
        opKey.pqcPublicKeyHash,
        opKey.keyVersion,
        opKey.roleMask,
        0
      );
      await tx.wait();
    }
  }

  return { orgBytes, opKey };
}

export async function registerOrganizationV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  orgId: string;
  adminUserId: string;
  metadataHash: string;
  requireApproval?: boolean;
  kmsSecret?: string;
}) {
  const orgBytes = await canonicalOrgId(params.orgId);
  const existing = await params.contract.getOrganization(orgBytes);
  if (existing.exists) return null;

  const orgAdminKey = await createIndependentIssuerKey({
    adminClient: params.adminClient,
    orgId: params.orgId,
    userId: params.adminUserId,
    roleMask: ROLE_ORG_ADMIN | ROLE_OPS_MASK,
    keyVersion: 1,
    kmsSecret: params.kmsSecret,
  });

  const metaCommitment = await toBytes32Hash(params.metadataHash, "growhaz:orgmeta:");
  return params.contract.registerOrganization(
    orgBytes,
    metaCommitment,
    orgAdminKey.wallet.address,
    Boolean(params.requireApproval)
  );
}

export async function anchorDocumentV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  provider: ethers.Provider;
  contractAddress: string;
  kmsSecret?: string;
  docId: string;
  orgId: string;
  actorUserId: string;
  merkleRoot: string;
  fileHash: string;
  contentHash: string;
  storageRef: string;
  totalChunks: number;
  totalTokens: number;
  docType: string;
  previousDocId?: string;
}) {
  const { orgBytes, opKey } = await ensureOrgAndKeyV2({
    adminClient: params.adminClient,
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    orgId: params.orgId,
    actorUserId: params.actorUserId,
    requiredRoleBit: ROLE_ISSUER,
    kmsSecret: params.kmsSecret,
  });

  const docBytes = await canonicalDocId(params.docId);
  const merkleBytes = await toBytes32Hash(params.merkleRoot, "growhaz:merkle:");
  const fileBytes = await toBytes32Hash(params.fileHash, "growhaz:file:");
  const contentBytes = await toBytes32Hash(params.contentHash, "growhaz:content:");
  const storageCommitment = await toBytes32Hash(params.storageRef, "growhaz:storage:");
  const docTypeHash = await toBytes32Hash(params.docType || "document", "growhaz:doctype:");
  const prevBytes = params.previousDocId
    ? await canonicalDocId(params.previousDocId)
    : ethers.ZeroHash;

  const pqcCanonical = JSON.stringify({
    op: "AnchorDocument",
    docId: docBytes,
    orgId: orgBytes,
    merkleRoot: merkleBytes,
    fileHash: fileBytes,
    contentHash: contentBytes,
    storageCommitment,
    docTypeHash,
    previousDocId: prevBytes,
    keyId: opKey.keyIdHash,
  });
  const pqcSig = await signMlDsa65(pqcCanonical, opKey.mlDsaSecretKeyB64);

  const nonce = BigInt(await params.contract.nonces(opKey.wallet.address));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const domain = await getDomain(params.provider, params.contractAddress);

  const ecdsaSignature = await opKey.wallet.signTypedData(
    domain,
    { AnchorDocument: EIP712_TYPES.AnchorDocument },
    {
      docId: docBytes,
      orgId: orgBytes,
      merkleRoot: merkleBytes,
      fileHash: fileBytes,
      contentHash: contentBytes,
      storageCommitment,
      totalChunks: params.totalChunks,
      totalTokens: params.totalTokens,
      docTypeHash,
      previousDocId: prevBytes,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      nonce,
      deadline,
    }
  );

  const tx = await params.contract.anchorDocument(
    {
      docId: docBytes,
      orgId: orgBytes,
      merkleRoot: merkleBytes,
      fileHash: fileBytes,
      contentHash: contentBytes,
      storageCommitment,
      totalChunks: params.totalChunks,
      totalTokens: params.totalTokens,
      docTypeHash,
      previousDocId: prevBytes,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      deadline,
    },
    ecdsaSignature
  );

  return {
    tx,
    keyIdLabel: opKey.keyIdLabel,
    keyIdHash: opKey.keyIdHash,
    actorIdentityHash: opKey.actorIdentityHash,
    signerAddress: opKey.wallet.address,
    ecdsaSignature,
    pqcAlgorithm: pqcSig.algorithm,
    pqcSignatureB64: pqcSig.signatureB64,
    pqcSignatureHash: pqcSig.signatureHash,
    mlDsaPublicKeyB64: opKey.mlDsaPublicKeyB64,
  };
}

export async function approveDocumentV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  provider: ethers.Provider;
  contractAddress: string;
  kmsSecret?: string;
  docId: string;
  orgId: string;
  approverUserId: string;
}) {
  const { opKey } = await ensureOrgAndKeyV2({
    adminClient: params.adminClient,
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    orgId: params.orgId,
    actorUserId: params.approverUserId,
    requiredRoleBit: ROLE_APPROVER,
    kmsSecret: params.kmsSecret,
  });

  const docBytes = await canonicalDocId(params.docId);
  const pqcSig = await signMlDsa65(
    JSON.stringify({ op: "ApproveDocument", docId: docBytes, keyId: opKey.keyIdHash }),
    opKey.mlDsaSecretKeyB64
  );
  const nonce = BigInt(await params.contract.nonces(opKey.wallet.address));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const domain = await getDomain(params.provider, params.contractAddress);

  const sig = await opKey.wallet.signTypedData(
    domain,
    { ApproveDocument: EIP712_TYPES.ApproveDocument },
    {
      docId: docBytes,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      nonce,
      deadline,
    }
  );

  const tx = await params.contract.approveDocument(
    docBytes,
    opKey.keyIdHash,
    pqcSig.signatureHash,
    deadline,
    sig
  );
  return {
    tx,
    keyIdLabel: opKey.keyIdLabel,
    keyIdHash: opKey.keyIdHash,
    signerAddress: opKey.wallet.address,
    pqcSignatureHash: pqcSig.signatureHash,
  };
}

export async function revokeDocumentV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  provider: ethers.Provider;
  contractAddress: string;
  kmsSecret?: string;
  docId: string;
  orgId: string;
  actorUserId: string;
  reason: string;
}) {
  const { opKey } = await ensureOrgAndKeyV2({
    adminClient: params.adminClient,
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    orgId: params.orgId,
    actorUserId: params.actorUserId,
    requiredRoleBit: ROLE_REVOKER,
    kmsSecret: params.kmsSecret,
  });

  const docBytes = await canonicalDocId(params.docId);
  const reasonHash = await toBytes32Hash(params.reason || "Revoked by issuer", "growhaz:revoke:");
  const pqcSig = await signMlDsa65(
    JSON.stringify({ op: "RevokeDocument", docId: docBytes, reasonHash, keyId: opKey.keyIdHash }),
    opKey.mlDsaSecretKeyB64
  );

  const nonce = BigInt(await params.contract.nonces(opKey.wallet.address));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const domain = await getDomain(params.provider, params.contractAddress);

  const sig = await opKey.wallet.signTypedData(
    domain,
    { RevokeDocument: EIP712_TYPES.RevokeDocument },
    {
      docId: docBytes,
      revokeReasonHash: reasonHash,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      nonce,
      deadline,
    }
  );

  return params.contract.revokeDocument(
    docBytes,
    reasonHash,
    opKey.keyIdHash,
    pqcSig.signatureHash,
    deadline,
    sig
  );
}

const STAGE_ENUM: Record<string, number> = {
  SUBMITTED: 1,
  REVIEWED: 2,
  APPROVED: 3,
  ISSUED: 4,
  DELIVERED: 5,
  COMPLETED: 6,
  VERIFIED: 7,
  SUPERSEDED: 8,
  REVOKED: 9,
};

export async function recordProcessStepV2(params: {
  adminClient: any;
  contract: ethers.Contract;
  provider: ethers.Provider;
  contractAddress: string;
  kmsSecret?: string;
  docId: string;
  orgId: string;
  actorUserId: string;
  stage: string;
  actorName: string;
  actorRole: string;
  notes: string;
  evidenceHash?: string;
}) {
  const { opKey } = await ensureOrgAndKeyV2({
    adminClient: params.adminClient,
    contract: params.contract,
    provider: params.provider,
    contractAddress: params.contractAddress,
    orgId: params.orgId,
    actorUserId: params.actorUserId,
    requiredRoleBit: ROLE_OPERATOR,
    kmsSecret: params.kmsSecret,
  });

  const stageNum = STAGE_ENUM[params.stage.trim().toUpperCase()] ?? 6;
  const docBytes = await canonicalDocId(params.docId);
  const actorIdHash = await toBytes32Hash(
    `${params.actorRole}:${params.actorName}`,
    "growhaz:actor:"
  );
  const evidenceHash = await toBytes32Hash(
    params.evidenceHash || params.notes,
    "growhaz:evidence:"
  );
  const notesHash = await toBytes32Hash(params.notes || params.stage, "growhaz:notes:");

  const pqcSig = await signMlDsa65(
    JSON.stringify({
      op: "RecordProcessStep",
      docId: docBytes,
      stage: stageNum,
      actorIdHash,
      evidenceHash,
      notesHash,
      keyId: opKey.keyIdHash,
    }),
    opKey.mlDsaSecretKeyB64
  );

  const nonce = BigInt(await params.contract.nonces(opKey.wallet.address));
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 600);
  const domain = await getDomain(params.provider, params.contractAddress);

  const sig = await opKey.wallet.signTypedData(
    domain,
    { RecordProcessStep: EIP712_TYPES.RecordProcessStep },
    {
      docId: docBytes,
      stage: stageNum,
      actorIdHash,
      evidenceHash,
      notesHash,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      nonce,
      deadline,
    }
  );

  return params.contract.recordProcessStep(
    {
      docId: docBytes,
      stage: stageNum,
      actorIdHash,
      evidenceHash,
      notesHash,
      keyId: opKey.keyIdHash,
      pqcSignatureHash: pqcSig.signatureHash,
      deadline,
    },
    sig
  );
}

const CHAIN_STATUS_NAMES: Record<number, string> = {
  0: "NONE",
  1: "PENDING_APPROVAL",
  2: "ACTIVE",
  3: "REVOKED",
  4: "SUPERSEDED",
};

/**
 * Privacy-safe public verification engine:
 * - Independently checks provided fileHash (if given), ML-DSA-65 issuer signature,
 *   organization verification status, and live Arbitrum One V2 contract state.
 * - NEVER returns raw DB rows, recipient PII, extracted_data, or storage paths.
 */
export async function verifyPublicDocumentV2(params: {
  adminClient: any;
  rpcUrl: string;
  contractAddress: string;
  doc: any;
  org: any | null;
  providedFileHash?: string;
}) {
  const { adminClient, rpcUrl, contractAddress, doc, org, providedFileHash } = params;
  const docKey = doc.tracking_id || doc.id;
  const orgId = doc.org_id || "platform";

  const expectedFileHash = String(doc.file_hash || "").toLowerCase().replace(/^0x/, "");
  const normProvidedHash = (providedFileHash || "").trim().toLowerCase().replace(/^0x/, "");
  let integrityVerified: boolean | null = normProvidedHash
    ? normProvidedHash === expectedFileHash
    : null;

  let onchainConfigured = Boolean(rpcUrl && contractAddress);
  let onchainReachable = false;
  let onchainExists = false;
  let onchainStatusNum = 0;
  let onchainStatusName = "UNKNOWN";
  let orgActiveOnChain = false;
  let issuerKeyActiveOnChain = false;
  let superseded = false;
  let supersededByDocId: string | null = null;
  let onchainError: string | null = null;

  if (onchainConfigured) {
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      const contract = new ethers.Contract(contractAddress, TRUST_V2_ABI, provider);
      const docBytes = await canonicalDocId(docKey);
      const chainDoc = await contract.getDocument(docBytes);
      onchainReachable = true;
      onchainExists = Boolean(chainDoc.exists);
      if (onchainExists) {
        onchainStatusNum = Number(chainDoc.status);
        onchainStatusName = CHAIN_STATUS_NAMES[onchainStatusNum] ?? "UNKNOWN";
        superseded =
          onchainStatusNum === 4 ||
          (chainDoc.supersededByDocId && chainDoc.supersededByDocId !== ethers.ZeroHash);
        supersededByDocId =
          chainDoc.supersededByDocId && chainDoc.supersededByDocId !== ethers.ZeroHash
            ? String(chainDoc.supersededByDocId)
            : null;
        if (normProvidedHash) {
          const chainFileHex = String(chainDoc.fileHash || "").toLowerCase().replace(/^0x/, "");
          if (chainFileHex && chainFileHex !== normProvidedHash) {
            integrityVerified = false;
          }
        }
        const orgInfo = await contract.getOrganization(chainDoc.orgId);
        orgActiveOnChain = Boolean(orgInfo.exists && orgInfo.active);
        const keyInfo = await contract.getIssuerKey(chainDoc.issuerKeyId);
        issuerKeyActiveOnChain = Boolean(keyInfo.exists && keyInfo.active);
      }
    } catch (e) {
      onchainError = e instanceof Error ? e.message : "On-chain query failed";
    }
  }

  // Verify issuer ML-DSA-65 signature when stored
  let issuerVerified = false;
  if (doc.issuer_key_id && doc.pqc_signature_b64) {
    const { data: keyRow } = await adminClient
      .from("trust_issuer_keys")
      .select("ml_dsa_65_public_key_b64, status, key_id_hash")
      .eq("key_id_label", doc.issuer_key_id)
      .maybeSingle();

    if (keyRow?.ml_dsa_65_public_key_b64 && keyRow.status !== "revoked") {
      const docBytes = await canonicalDocId(docKey);
      const orgBytes = await canonicalOrgId(orgId);
      const merkleBytes = await toBytes32Hash(doc.merkle_root || "", "growhaz:merkle:");
      const fileBytes = await toBytes32Hash(doc.file_hash || "", "growhaz:file:");
      const contentBytes = await toBytes32Hash(doc.content_hash || "", "growhaz:content:");
      const storageCommitment = await toBytes32Hash(doc.ipfs_cid || "", "growhaz:storage:");
      const docTypeHash = await toBytes32Hash(doc.document_type || "document", "growhaz:doctype:");
      const prevDocId = String(doc.extracted_data?.previousDocId || "").trim();
      const prevBytes = prevDocId ? await canonicalDocId(prevDocId) : ethers.ZeroHash;
      const canonical = JSON.stringify({
        op: "AnchorDocument",
        docId: docBytes,
        orgId: orgBytes,
        merkleRoot: merkleBytes,
        fileHash: fileBytes,
        contentHash: contentBytes,
        storageCommitment,
        docTypeHash,
        previousDocId: prevBytes,
        keyId: keyRow.key_id_hash,
      });
      const sigOk = verifyMlDsa65(canonical, doc.pqc_signature_b64, keyRow.ml_dsa_65_public_key_b64);
      issuerVerified = sigOk && (!onchainExists || issuerKeyActiveOnChain);
    }
  }

  const organizationVerified = Boolean(
    (!doc.org_id || (org && org.status === "verified")) &&
      (!onchainExists || orgActiveOnChain)
  );
  const isRevoked =
    onchainStatusNum === 3 ||
    doc.status === "revoked" ||
    doc.document_state === "revoked";
  const isSuperseded = superseded || doc.document_state === "superseded";
  const isPendingApproval = onchainStatusNum === 1 || doc.document_state === "pending_approval";
  const documentActive =
    !isRevoked &&
    !isSuperseded &&
    !isPendingApproval &&
    (!onchainExists || onchainStatusNum === 2);

  let verdict:
    | "verified"
    | "revoked"
    | "superseded"
    | "pending_approval"
    | "tampered"
    | "inconclusive"
    | "verification_failed" = "inconclusive";

  if (isRevoked) verdict = "revoked";
  else if (isSuperseded) verdict = "superseded";
  else if (isPendingApproval) verdict = "pending_approval";
  else if (integrityVerified === false) verdict = "tampered";
  else if (!onchainConfigured || !onchainReachable || !onchainExists) verdict = "inconclusive";
  else if (documentActive && issuerVerified && organizationVerified) verdict = "verified";
  else verdict = "verification_failed";

  return {
    success: true,
    verdict,
    checks: {
      integrityVerified,
      issuerVerified,
      organizationVerified,
      documentActive,
      revoked: isRevoked,
      superseded: isSuperseded,
    },
    chain: {
      configured: onchainConfigured,
      reachable: onchainReachable,
      exists: onchainExists,
      status: onchainStatusName,
      supersededByDocId,
      txHash: doc.chain_tx_hash ?? null,
      blockNumber: doc.chain_block_number ?? null,
      network: doc.chain_network ?? null,
      explorerUrl: doc.chain_explorer_url ?? null,
      error: onchainError,
    },
    document: {
      trackingId: doc.tracking_id ?? doc.id,
      documentName: doc.document_name ?? "Verified Document",
      documentType: doc.document_type ?? "Document",
      organizationName: org?.org_name ?? doc.issuer_name ?? "Verified Issuer",
      fileHashPrefix: expectedFileHash ? expectedFileHash.slice(0, 16) : null,
      merkleRoot: doc.merkle_root ?? null,
      anchoredAt: doc.anchored_at ?? doc.created_at ?? null,
      pqcAlgorithm: doc.pqc_algorithm || "ML-DSA-65",
    },
  };
}
