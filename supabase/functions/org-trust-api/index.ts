// Gasless Multi-Organization Trust & Certificate Verification API
// Handles organization registration, API key issuance, backend gasless blockchain anchoring,
// and step-by-step verification timeline updates without requiring any user wallet.
import { ethers } from "npm:ethers@6.13.4";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";
import {
  anchorDocumentV2,
  approveDocumentV2,
  canonicalOrgId,
  recordProcessStepV2,
  registerOrganizationV2,
  revokeDocumentV2,
  TRUST_V2_ABI,
  verifyPublicDocumentV2,
} from "../shared/trustV2.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
};

const LEGACY_REGISTRY_ADDRESS = "0x358AA13c52544ECCEF6B0ADD0f801012ADAD5eE3";
const LEGACY_USER_REGISTRY_ADDRESS = "0xd9145CCE52D386f254917e481eB44e9943F39138";
const TRUST_REGISTRY_ADDRESS = Deno.env.get("TRUST_REGISTRY_ADDRESS") || "";
const KMS_ENCRYPTION_KEY = Deno.env.get("KMS_ENCRYPTION_KEY") || "";
const RENDER_BACKEND_URL = (Deno.env.get("RENDER_BACKEND_URL") || "").replace(/\/+$/, "");
const BACKEND_SHARED_SECRET = Deno.env.get("BACKEND_SHARED_SECRET") || "";
const FRONTEND_BASE_URL = (Deno.env.get("FRONTEND_BASE_URL") || "https://growhaz.com").replace(/\/+$/, "");
const NETWORK = Deno.env.get("CHAIN_NETWORK") || "arbitrumOne";
const EXPLORER =
  Deno.env.get("CHAIN_EXPLORER_URL") ||
  (NETWORK === "arbitrumOne" ? "https://arbiscan.io" : "https://sepolia.etherscan.io");

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function forwardToRenderBackend(path: string, payload: Record<string, unknown>) {
  if (!RENDER_BACKEND_URL || !BACKEND_SHARED_SECRET) return null;
  try {
    const res = await fetch(`${RENDER_BACKEND_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Backend-Secret": BACKEND_SHARED_SECRET,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  } catch (err) {
    console.warn("Render backend bridge fallback:", err);
    return null;
  }
}

async function resolveDocumentByIdentifier(admin: any, rawId: string) {
  const clean = rawId.trim();
  if (!clean) return null;
  if (UUID_REGEX.test(clean)) {
    const { data } = await admin.from("verified_documents").select("*").eq("id", clean).maybeSingle();
    if (data) return data;
  }
  for (const col of ["tracking_id", "file_hash", "merkle_root"] as const) {
    const { data } = await admin
      .from("verified_documents")
      .select("*")
      .eq(col, clean)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) return data;
  }
  return null;
}

const DOC_ABI = [
  "function registerDocument(string _docId, string _merkleRoot, string _fileHash, string _contentIpfsCid, string _metadataIpfsCid, uint256 _totalChunks, string _docType) public",
];

const ORG_ABI = [
  "function registerUser(string _name, string _email, string _role) public",
];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateApiKey(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `gh_org_${hex}`;
}

async function isUserAdmin(admin: any, userId: string): Promise<boolean> {
  if (!userId) return false;
  try {
    const { data, error } = await admin.rpc("has_role", {
      _user_id: userId,
      _role: "admin",
    });
    if (!error && data === true) return true;
  } catch {
    // fallback to direct table lookup
  }
  const { data: roleRow } = await admin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!roleRow;
}

async function listAllAuthUsers(admin: any): Promise<any[]> {
  const allUsers: any[] = [];
  let page = 1;
  while (page <= 10) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage: 1000,
    });
    if (error || !data?.users?.length) break;
    allUsers.push(...data.users);
    if (data.users.length < 1000) break;
    page++;
  }
  return allUsers;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  const RPC_URL =
    Deno.env.get("ARBITRUM_RPC_URL") || Deno.env.get("BLOCKCHAIN_RPC_URL") || "";
  const PRIVATE_KEY = Deno.env.get("BLOCKCHAIN_PRIVATE_KEY") || "";
  const activeDocContract = TRUST_REGISTRY_ADDRESS || LEGACY_REGISTRY_ADDRESS;

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "").trim();

    // 1. Privacy-safe Public Verification (live chain + ML-DSA-65 + hash check; NO PII / raw DB dump)
    if (action === "verify_public") {
      const identifier = String(body.documentId || body.trackingId || body.identifier || "").trim();
      if (!identifier) return json({ error: "documentId or trackingId is required" }, 400);

      const doc = await resolveDocumentByIdentifier(admin, identifier);
      if (!doc) return json({ error: "Document not found" }, 404);

      let org = null;
      if (doc.org_id) {
        const { data: orgRow } = await admin
          .from("trust_organizations")
          .select("id, org_name, org_type, domain, status, onchain_profile_tx, onchain_profile_block, onchain_explorer_url, created_at")
          .eq("id", doc.org_id)
          .maybeSingle();
        org = orgRow;
      }

      const providedFileHash = String(body.fileHash || "").trim() || undefined;
      const result = await verifyPublicDocumentV2({
        adminClient: admin,
        rpcUrl: RPC_URL,
        contractAddress: TRUST_REGISTRY_ADDRESS,
        doc,
        org,
        providedFileHash,
      });

      const { data: steps } = await admin
        .from("trust_verification_steps")
        .select("step_order, step_name, status, tx_hash, updated_at")
        .eq("document_id", doc.id)
        .order("step_order", { ascending: true });

      const logStatus =
        result.verdict === "verified"
          ? "verified"
          : result.verdict === "revoked"
          ? "revoked"
          : result.verdict === "tampered"
          ? "tampered"
          : result.verdict;

      await admin.from("verification_logs").insert({
        user_id: doc.user_id,
        document_name: doc.document_name,
        file_hash: doc.file_hash,
        content_hash: doc.content_hash,
        file_hash_match: result.checks.integrityVerified === true,
        content_hash_match: result.checks.issuerVerified,
        status: logStatus,
        matched_document_id: doc.id,
      });

      return json({
        ...result,
        organization: org
          ? {
              id: org.id,
              org_name: org.org_name,
              org_type: org.org_type,
              domain: org.domain,
              status: org.status,
              onchain_profile_tx: org.onchain_profile_tx,
              onchain_explorer_url: org.onchain_explorer_url,
            }
          : null,
        steps: steps || [],
      });
    }

    // Resolve caller: either X-API-Key (scoped org integration) OR Bearer JWT (logged-in user)
    const apiKeyHeader = (req.headers.get("x-api-key") || "").trim();
    const authHeader = (req.headers.get("Authorization") || "").replace("Bearer ", "").trim();

    let callerUserId = "";
    let callerOrg: any = null;
    let callerScopes: string[] | null = null;

    if (apiKeyHeader) {
      const keyHash = await sha256Hex(apiKeyHeader);
      // 1a. Check scoped API keys first
      const { data: scopedKey } = await admin
        .from("trust_api_keys")
        .select("*")
        .eq("key_hash", keyHash)
        .is("revoked_at", null)
        .maybeSingle();

      if (scopedKey) {
        if (scopedKey.expires_at && new Date(scopedKey.expires_at).getTime() <= Date.now()) {
          return json({ error: "API key expired" }, 401);
        }
        const { data: scopedOrg } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("id", scopedKey.org_id)
          .maybeSingle();
        if (!scopedOrg || scopedOrg.status !== "verified") {
          return json({ error: "Organization is not active/verified" }, 403);
        }
        callerOrg = scopedOrg;
        callerUserId = scopedKey.user_id || scopedOrg.user_id;
        callerScopes = Array.isArray(scopedKey.scopes) ? scopedKey.scopes : [];
      } else {
        // 1b. Legacy org API key gets standard non-privileged scopes only (no revoke/approve/keys)
        const { data: orgByKey } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("api_key_hash", keyHash)
          .maybeSingle();
        if (!orgByKey) return json({ error: "Invalid organization API key" }, 401);
        if (orgByKey.status !== "verified") {
          return json({ error: `Organization is ${orgByKey.status} and awaiting admin approval` }, 403);
        }
        callerOrg = orgByKey;
        callerUserId = orgByKey.user_id;
        callerScopes = ["issue", "process", "verify", "stats"];
      }
    } else if (authHeader) {
      const { data: userData, error: userErr } = await admin.auth.getUser(authHeader);
      if (userErr || !userData?.user) return json({ error: "Not authenticated" }, 401);
      callerUserId = userData.user.id;
    } else {
      return json({ error: "Authentication or X-API-Key required" }, 401);
    }

    const hasScope = (scope: string) =>
      callerScopes === null || callerScopes.includes(scope) || callerScopes.includes("*");

    const hasOrgRole = async (orgId: string, orgOwnerId: string | undefined, roles: string[]) => {
      if (orgOwnerId && orgOwnerId === callerUserId) {
        // Owner holds operational & admin roles, unless checking explicit approver-only isolation handled separately
        return true;
      }
      const { data: member } = await admin
        .from("trust_org_members")
        .select("role, status")
        .eq("org_id", orgId)
        .eq("user_id", callerUserId)
        .eq("status", "active")
        .maybeSingle();
      return Boolean(member && (member.role === "org_admin" || roles.includes(member.role)));
    };

    // 2. Register an Organization / College / Company (pending admin KYC review)
    if (action === "register_org") {
      const orgName = String(body.orgName || "").trim();
      const orgType = String(body.orgType || "company").trim();
      const domain = String(body.domain || "").trim();
      const registrationNumber = String(body.registrationNumber || "").trim();
      const contactEmail = String(body.contactEmail || "").trim();
      if (!orgName) return json({ error: "orgName is required" }, 400);

      const requestedTier = String(body.pricingTier || "").trim();
      const pricingTier =
        requestedTier === "partner_org" ||
        requestedTier === "partner_company" ||
        requestedTier === "standard"
          ? requestedTier
          : ["college", "institute", "coaching", "government"].includes(orgType.toLowerCase())
          ? "partner_org"
          : "partner_company";

      const pricePerDocument =
        pricingTier === "partner_org" ? 59 : pricingTier === "partner_company" ? 69 : 99;

      const orgId = crypto.randomUUID();
      const rawApiKey = generateApiKey();
      const apiKeyHash = await sha256Hex(rawApiKey);
      const apiKeyPrefix = rawApiKey.slice(0, 14) + "...";

      const { data: inserted, error: insErr } = await admin
        .from("trust_organizations")
        .insert({
          id: orgId,
          user_id: callerUserId,
          org_name: orgName,
          org_type: orgType,
          pricing_tier: pricingTier,
          price_per_document: pricePerDocument,
          domain,
          registration_number: registrationNumber,
          contact_email: contactEmail,
          api_key_hash: apiKeyHash,
          api_key_prefix: apiKeyPrefix,
          status: "pending_review",
        })
        .select()
        .single();

      if (insErr) return json({ error: insErr.message }, 500);

      await admin.from("trust_org_members").upsert(
        {
          org_id: orgId,
          user_id: callerUserId,
          role: "org_admin",
          status: "active",
          granted_by: callerUserId,
        },
        { onConflict: "org_id,user_id" }
      );

      return json({
        success: true,
        pendingApproval: true,
        organization: inserted,
        apiKey: rawApiKey, // Returned once upon creation
      });
    }

    // 2b. Admin KYC Approval / Suspension for Organizations (anchors on Arbitrum One once approved)
    if (action === "approve_org") {
      if (!(await isUserAdmin(admin, callerUserId))) {
        return json({ error: "Admin role required" }, 403);
      }

      const orgId = String(body.orgId || "").trim();
      const approve = body.approve !== false;
      if (!orgId) return json({ error: "orgId is required" }, 400);

      const { data: orgRow } = await admin
        .from("trust_organizations")
        .select("*")
        .eq("id", orgId)
        .maybeSingle();
      if (!orgRow) return json({ error: "Organization not found" }, 404);

      const nextTier = String(body.pricingTier || orgRow.pricing_tier || "partner_org");
      const nextPrice =
        typeof body.pricePerDocument === "number"
          ? body.pricePerDocument
          : orgRow.price_per_document ?? (nextTier === "partner_org" ? 59 : nextTier === "partner_company" ? 69 : 99);

      if (!approve || body.reject === true) {
        const nextStatus = body.reject === true ? "rejected" : "suspended";
        if (TRUST_REGISTRY_ADDRESS && RPC_URL && PRIVATE_KEY && orgRow.onchain_profile_tx) {
          try {
            const provider = new ethers.JsonRpcProvider(RPC_URL);
            const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
            const contract = new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet);
            const tx = await contract.setOrganizationStatus(await canonicalOrgId(orgId), false);
            await tx.wait();
          } catch (chainErr) {
            console.warn("On-chain org deactivate warning:", chainErr);
          }
        }
        const { data: suspended, error: suspErr } = await admin
          .from("trust_organizations")
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq("id", orgId)
          .select()
          .single();
        if (suspErr) return json({ error: suspErr.message }, 500);
        return json({ success: true, organization: suspended });
      }

      let txHash = orgRow.onchain_profile_tx || "";
      let blockNumber: number | null = orgRow.onchain_profile_block ?? null;
      let explorerUrl = orgRow.onchain_explorer_url || "";
      let relayerAddr = orgRow.relayer_address || "";

      if (!txHash && RPC_URL && PRIVATE_KEY) {
        const metadataHash = await sha256Hex(
          JSON.stringify({
            orgName: orgRow.org_name,
            orgType: orgRow.org_type,
            domain: orgRow.domain,
            registrationNumber: orgRow.registration_number,
            contactEmail: orgRow.contact_email,
          })
        );
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        relayerAddr = wallet.address;
        const tx = TRUST_REGISTRY_ADDRESS
          ? await registerOrganizationV2({
              adminClient: admin,
              contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
              orgId: orgRow.id,
              adminUserId: orgRow.user_id,
              metadataHash,
              kmsSecret: KMS_ENCRYPTION_KEY,
            })
          : await new ethers.Contract(LEGACY_USER_REGISTRY_ADDRESS, ORG_ABI, wallet).registerUser(
              orgRow.org_name,
              orgRow.contact_email || orgRow.domain || orgRow.org_name,
              orgRow.org_type
            );
        if (tx) {
          const receipt = await tx.wait();
          txHash = tx.hash;
          blockNumber = receipt?.blockNumber ?? null;
          explorerUrl = `${EXPLORER}/tx/${tx.hash}`;
        }
      }

      const { data: updatedOrg, error: updErr } = await admin
        .from("trust_organizations")
        .update({
          status: "verified",
          pricing_tier: nextTier,
          price_per_document: nextPrice,
          approved_by: callerUserId,
          approved_at: new Date().toISOString(),
          onchain_profile_tx: txHash,
          onchain_profile_block: blockNumber,
          onchain_explorer_url: explorerUrl,
          relayer_address: relayerAddr,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orgId)
        .select()
        .single();
      if (updErr) return json({ error: updErr.message }, 500);

      await admin.from("trust_org_members").upsert(
        {
          org_id: orgId,
          user_id: orgRow.user_id,
          role: "org_admin",
          status: "active",
          granted_by: callerUserId,
        },
        { onConflict: "org_id,user_id" }
      );

      return json({ success: true, organization: updatedOrg });
    }

    // 2c. Admin: Grant Organization Access directly by User Email (no user self-apply needed)
    if (action === "admin_grant_org_by_email") {
      if (!(await isUserAdmin(admin, callerUserId))) {
        return json({ error: "Admin role required" }, 403);
      }

      const email = String(body.email || "").trim().toLowerCase();
      const orgName = String(body.orgName || "").trim();
      const orgType = String(body.orgType || "coaching").trim();
      const domain = String(body.domain || "").trim();
      const registrationNumber = String(body.registrationNumber || "").trim();
      const regenerateKey = body.regenerateKey === true;

      if (!email || !orgName) {
        return json({ error: "email and orgName are required" }, 400);
      }

      const authUsers = await listAllAuthUsers(admin);
      const targetUser = authUsers.find(
        (u) => String(u.email || "").trim().toLowerCase() === email
      );
      if (!targetUser) {
        return json(
          { error: "No account found with this email. Ask the user to sign up first." },
          404
        );
      }

      const requestedTier = String(body.pricingTier || "").trim();
      const pricingTier =
        requestedTier === "partner_org" ||
        requestedTier === "partner_company" ||
        requestedTier === "standard"
          ? requestedTier
          : orgType.toLowerCase() === "company"
          ? "partner_company"
          : "partner_org";

      const defaultPrice =
        pricingTier === "partner_org" ? 59 : pricingTier === "partner_company" ? 69 : 99;
      const customPrice =
        body.pricePerDocument !== undefined &&
        body.pricePerDocument !== null &&
        body.pricePerDocument !== "" &&
        !isNaN(Number(body.pricePerDocument))
          ? Math.max(0, Math.round(Number(body.pricePerDocument)))
          : defaultPrice;

      const { data: existingOrg } = await admin
        .from("trust_organizations")
        .select("*")
        .eq("user_id", targetUser.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      const orgId = existingOrg?.id || crypto.randomUUID();
      let rawApiKey = "";
      let apiKeyHash = existingOrg?.api_key_hash || "";
      let apiKeyPrefix = existingOrg?.api_key_prefix || "";

      if (!existingOrg || regenerateKey || !apiKeyHash) {
        rawApiKey = generateApiKey();
        apiKeyHash = await sha256Hex(rawApiKey);
        apiKeyPrefix = rawApiKey.slice(0, 14) + "...";
      }

      let txHash = existingOrg?.onchain_profile_tx || "";
      let blockNumber: number | null = existingOrg?.onchain_profile_block ?? null;
      let explorerUrl = existingOrg?.onchain_explorer_url || "";
      let relayerAddr = existingOrg?.relayer_address || "";

      if (!txHash && RPC_URL && PRIVATE_KEY) {
        try {
          const metadataHash = await sha256Hex(
            JSON.stringify({
              orgName,
              orgType,
              domain,
              registrationNumber,
              contactEmail: email,
            })
          );
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          relayerAddr = wallet.address;
          const tx = TRUST_REGISTRY_ADDRESS
            ? await registerOrganizationV2({
                adminClient: admin,
                contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
                orgId,
                adminUserId: targetUser.id,
                metadataHash,
                kmsSecret: KMS_ENCRYPTION_KEY,
              })
            : await new ethers.Contract(LEGACY_USER_REGISTRY_ADDRESS, ORG_ABI, wallet).registerUser(
                orgName,
                email,
                orgType
              );
          if (tx) {
            const receipt = await tx.wait();
            txHash = tx.hash;
            blockNumber = receipt?.blockNumber ?? null;
            explorerUrl = `${EXPLORER}/tx/${tx.hash}`;
          }
        } catch (chainErr) {
          console.warn("Admin grant on-chain org warning:", chainErr);
        }
      }

      const nowIso = new Date().toISOString();
      let savedOrg: any = null;
      if (existingOrg) {
        const { data: updated, error: updErr } = await admin
          .from("trust_organizations")
          .update({
            org_name: orgName,
            org_type: orgType,
            pricing_tier: pricingTier,
            price_per_document: customPrice,
            domain: domain || existingOrg.domain || "",
            registration_number: registrationNumber || existingOrg.registration_number || "",
            contact_email: email,
            api_key_hash: apiKeyHash,
            api_key_prefix: apiKeyPrefix,
            status: "verified",
            onchain_profile_tx: txHash,
            onchain_profile_block: blockNumber,
            onchain_explorer_url: explorerUrl,
            relayer_address: relayerAddr,
            updated_at: nowIso,
          })
          .eq("id", existingOrg.id)
          .select()
          .single();
        if (updErr) return json({ error: updErr.message }, 500);
        savedOrg = updated;
      } else {
        const { data: inserted, error: insErr } = await admin
          .from("trust_organizations")
          .insert({
            id: orgId,
            user_id: targetUser.id,
            org_name: orgName,
            org_type: orgType,
            pricing_tier: pricingTier,
            price_per_document: customPrice,
            domain,
            registration_number: registrationNumber,
            contact_email: email,
            api_key_hash: apiKeyHash,
            api_key_prefix: apiKeyPrefix,
            status: "verified",
            onchain_profile_tx: txHash,
            onchain_profile_block: blockNumber,
            onchain_explorer_url: explorerUrl,
            relayer_address: relayerAddr,
          })
          .select()
          .single();
        if (insErr) return json({ error: insErr.message }, 500);
        savedOrg = inserted;
      }

      await admin.from("trust_org_members").upsert(
        {
          org_id: savedOrg.id,
          user_id: targetUser.id,
          role: "org_admin",
          status: "active",
          granted_by: callerUserId,
        },
        { onConflict: "org_id,user_id" }
      );

      return json({
        success: true,
        organization: savedOrg,
        apiKey: rawApiKey || null,
        userEmail: targetUser.email,
      });
    }

    // 2d. Admin: List all organizations with owner email, name & document count
    if (action === "admin_list_orgs") {
      if (!(await isUserAdmin(admin, callerUserId))) {
        return json({ error: "Admin role required" }, 403);
      }

      const { data: orgRows, error: orgListErr } = await admin
        .from("trust_organizations")
        .select("*")
        .order("created_at", { ascending: false });
      if (orgListErr) return json({ error: orgListErr.message }, 500);

      const authUsers = await listAllAuthUsers(admin);
      const emailByUserId = new Map<string, string>();
      for (const u of authUsers) {
        if (u.id && u.email) emailByUserId.set(u.id, u.email);
      }

      const userIds = [...new Set((orgRows || []).map((o: any) => o.user_id).filter(Boolean))];
      const nameByUserId = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profiles } = await admin
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", userIds);
        for (const p of profiles || []) {
          nameByUserId.set(p.user_id, p.full_name);
        }
      }

      const orgIds = (orgRows || []).map((o: any) => o.id);
      const docCountByOrg = new Map<string, number>();
      if (orgIds.length > 0) {
        const { data: docRefs } = await admin
          .from("verified_documents")
          .select("org_id")
          .in("org_id", orgIds);
        for (const d of docRefs || []) {
          if (d.org_id) docCountByOrg.set(d.org_id, (docCountByOrg.get(d.org_id) || 0) + 1);
        }
      }

      const enriched = (orgRows || []).map((o: any) => ({
        ...o,
        owner_email: emailByUserId.get(o.user_id) || o.contact_email || "",
        owner_name: nameByUserId.get(o.user_id) || "",
        documents_count: docCountByOrg.get(o.id) || 0,
      }));

      return json({ success: true, organizations: enriched });
    }

    // 2e. Rotate Organization API Key (verified owner)
    if (action === "rotate_api_key") {
      const orgId = String(body.orgId || "").trim();
      if (!orgId) return json({ error: "orgId is required" }, 400);

      const { data: orgRow } = await admin
        .from("trust_organizations")
        .select("*")
        .eq("id", orgId)
        .maybeSingle();
      if (!orgRow) return json({ error: "Organization not found" }, 404);
      if (orgRow.user_id !== callerUserId && !(await isUserAdmin(admin, callerUserId))) {
        return json({ error: "Unauthorized" }, 403);
      }
      if (orgRow.status !== "verified") {
        return json({ error: "Organization must be approved before rotating API keys" }, 403);
      }

      const rawApiKey = generateApiKey();
      const apiKeyHash = await sha256Hex(rawApiKey);
      const apiKeyPrefix = rawApiKey.slice(0, 14) + "...";

      const { error: rotErr } = await admin
        .from("trust_organizations")
        .update({
          api_key_hash: apiKeyHash,
          api_key_prefix: apiKeyPrefix,
          updated_at: new Date().toISOString(),
        })
        .eq("id", orgId);
      if (rotErr) return json({ error: rotErr.message }, 500);

      return json({ success: true, apiKey: rawApiKey, apiKeyPrefix });
    }

    // 2f. Organization Dashboard Stats (coins, registered docs, verification logs, API jobs)
    if (action === "org_dashboard_stats") {
      const requestedOrgId = String(body.orgId || "").trim();
      const callerIsAdmin = await isUserAdmin(admin, callerUserId);

      let org: any = null;
      if (requestedOrgId) {
        const { data: found } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("id", requestedOrgId)
          .maybeSingle();
        if (found && (found.user_id === callerUserId || callerIsAdmin)) {
          org = found;
        }
      } else {
        const { data: ownOrg } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("user_id", callerUserId)
          .eq("status", "verified")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        org = ownOrg;
      }

      if (!org) {
        return json({ error: "No approved organization found for this account" }, 403);
      }
      if (org.status !== "verified" && !callerIsAdmin) {
        return json({ error: "Organization access is pending admin approval" }, 403);
      }

      const [{ data: balRow }, { data: docs }, { data: jobs }] = await Promise.all([
        admin
          .from("coin_balances")
          .select("balance")
          .eq("user_id", org.user_id)
          .maybeSingle(),
        admin
          .from("verified_documents")
          .select("*")
          .eq("org_id", org.id)
          .order("created_at", { ascending: false })
          .limit(200),
        admin
          .from("document_jobs")
          .select("*")
          .eq("org_id", org.id)
          .order("created_at", { ascending: false })
          .limit(100),
      ]);

      const docList = docs || [];
      const docIds = docList.map((d: any) => d.id);
      let verificationLogs: any[] = [];
      if (docIds.length > 0) {
        const { data: logs } = await admin
          .from("verification_logs")
          .select("*")
          .in("matched_document_id", docIds)
          .order("created_at", { ascending: false })
          .limit(200);
        verificationLogs = logs || [];
      }

      const jobList = jobs || [];
      const totalRegistered = docList.length;
      const totalRevoked = docList.filter((d: any) => d.status === "revoked" || !!d.revoked_at).length;
      const totalActive = totalRegistered - totalRevoked;
      const totalVerified = verificationLogs.length;
      const totalApiJobs = jobList.length;
      const totalCoinsSpent = docList.reduce(
        (sum: number, d: any) => sum + Number(d.anchor_cost_coins || 0),
        0
      );

      return json({
        success: true,
        organization: {
          id: org.id,
          user_id: org.user_id,
          org_name: org.org_name,
          org_type: org.org_type,
          pricing_tier: org.pricing_tier,
          price_per_document: org.price_per_document,
          domain: org.domain,
          registration_number: org.registration_number,
          contact_email: org.contact_email,
          api_key_prefix: org.api_key_prefix,
          status: org.status,
          onchain_profile_tx: org.onchain_profile_tx,
          onchain_profile_block: org.onchain_profile_block,
          onchain_explorer_url: org.onchain_explorer_url,
          relayer_address: org.relayer_address,
          created_at: org.created_at,
        },
        coinBalance: Number(balRow?.balance || 0),
        documents: docList,
        verificationLogs,
        jobs: jobList,
        stats: {
          totalRegistered,
          totalActive,
          totalRevoked,
          totalVerified,
          totalApiJobs,
          totalCoinsSpent,
        },
      });
    }

    // 3. List user's organizations
    if (action === "list_orgs") {
      const { data: orgs, error: listErr } = await admin
        .from("trust_organizations")
        .select("id, org_name, org_type, pricing_tier, price_per_document, domain, registration_number, contact_email, api_key_prefix, status, onchain_profile_tx, onchain_profile_block, onchain_explorer_url, relayer_address, created_at")
        .eq("user_id", callerUserId)
        .order("created_at", { ascending: false });
      if (listErr) return json({ error: listErr.message }, 500);
      return json({ success: true, organizations: orgs || [] });
    }

    // 4. Issue & Gaslessly Anchor Certificate / Document (via UI or X-API-Key)
    if (action === "issue_certificate") {
      if (!hasScope("issue")) {
        return json({ error: "API key lacks 'issue' permission" }, 403);
      }
      const documentName = String(body.documentName || "").trim();
      const documentType = String(body.documentType || "Certificate").trim();
      const recipientName = String(body.recipientName || "").trim();
      const certificateCode = String(body.certificateCode || "").trim();
      const verifiedByInput = String(body.verifiedBy || body.issuedBy || "").trim();
      const completedByInput = String(body.completedBy || "").trim();
      const storageTier =
        String(body.storageTier || "hash_only").trim() === "onchain_storage"
          ? "onchain_storage"
          : "hash_only";
      const orgId = String(body.orgId || callerOrg?.id || "").trim();

      if (!documentName) return json({ error: "documentName is required" }, 400);

      let orgRecord = callerOrg;
      if (!orgRecord && orgId) {
        const { data: foundOrg } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("id", orgId)
          .maybeSingle();
        if (foundOrg && (await hasOrgRole(foundOrg.id, foundOrg.user_id, ["issuer"]))) {
          orgRecord = foundOrg;
        }
      }

      if (orgRecord && orgRecord.status !== "verified") {
        return json({ error: "Organization is pending admin approval" }, 403);
      }

      // Forward to Render Blockchain Backend (QuickNode + ArDrive + QR) when configured
      if (orgRecord) {
        const bridged = await forwardToRenderBackend("/api/v1/certificates/issue", {
          orgId: orgRecord.id,
          userId: callerUserId,
          documentName,
          documentType,
          recipientName,
          certificateCode,
          issuedBy: verifiedByInput || orgRecord.org_name,
          completedBy: completedByInput || verifiedByInput || orgRecord.org_name,
          storageTier,
          fileHash: body.fileHash || "",
        });
        if (bridged && bridged.ok) {
          return json(bridged.data, bridged.status);
        }
        if (bridged && bridged.status === 402) {
          return json(bridged.data, 402);
        }
      }

      const { data: rpcPrice, error: priceErr } = await admin.rpc("get_document_price_coins", {
        p_user_id: callerUserId,
        p_org_id: orgRecord?.id ?? null,
      });
      const fallbackTierPrice = storageTier === "onchain_storage" ? 299 : 99;
      const priceCoins =
        storageTier === "onchain_storage"
          ? 299
          : !priceErr && typeof rpcPrice === "number" && rpcPrice >= 0
          ? rpcPrice
          : fallbackTierPrice;

      let charged = false;
      if (priceCoins > 0) {
        const { error: payErr } = await admin.rpc("spend_user_coins", {
          p_user_id: callerUserId,
          p_amount: priceCoins,
          p_description: `Certificate issuance (${storageTier}): ${documentName}`,
        });
        if (payErr) return json({ error: payErr.message || "Insufficient coins" }, 402);
        charged = true;
      }

      const refundIfCharged = async (reason: string) => {
        if (!charged || priceCoins <= 0) return;
        try {
          await admin.rpc("update_coin_balance", {
            p_user_id: callerUserId,
            p_amount: priceCoins,
            p_type: "refund",
            p_description: reason,
            p_reference_id: null,
            p_razorpay_payment_id: null,
            p_razorpay_order_id: null,
          });
        } catch (refErr) {
          console.error("Certificate coin refund error:", refErr);
        }
      };

      const verifierLabel = verifiedByInput || orgRecord?.org_name || "Growhaz Trust Authority";
      const completedLabel = completedByInput || verifierLabel;
      const canonicalPayload = JSON.stringify({
        documentName,
        documentType,
        recipientName,
        certificateCode,
        verifiedBy: verifierLabel,
        completedBy: completedLabel,
        storageTier,
        orgId: orgRecord?.id || null,
        issuedAt: new Date().toISOString(),
      });
      const contentHash = String(body.contentHash || (await sha256Hex(canonicalPayload)));
      const fileHash = String(body.fileHash || (await sha256Hex(`${documentName}|${certificateCode}|${recipientName}`)));
      const trackingId = certificateCode || `GHZ-${Date.now().toString(36).toUpperCase()}`;

      const { data: docRow, error: docInsErr } = await admin
        .from("verified_documents")
        .insert({
          user_id: callerUserId,
          org_id: orgRecord?.id || null,
          document_name: documentName,
          document_type: documentType,
          file_hash: fileHash,
          content_hash: contentHash,
          merkle_root: contentHash,
          normalized_text: `${documentName} ${documentType} ${certificateCode} ${verifierLabel}`.toLowerCase(),
          storage_path: `certificates/${callerUserId}/${trackingId}.json`,
          tracking_id: trackingId,
          verified_by: verifierLabel,
          last_updated: new Date().toISOString(),
          anchor_cost_coins: priceCoins,
          issuer_user_id: callerUserId,
          issuer_name: orgRecord?.org_name || verifierLabel,
          extracted_data: {
            certificate_id: trackingId,
            issued_by: verifierLabel,
            completed_by: completedLabel,
            storage_tier: storageTier,
            organization_type: orgRecord?.org_type || "organization",
          },
          status: "pending",
          document_state: "submitted",
          anchor_status: "pending",
        })
        .select()
        .single();

      if (docInsErr || !docRow) {
        await refundIfCharged(`Refund: certificate insert failed (${documentName})`);
        return json({ error: docInsErr?.message || "Insert failed" }, 500);
      }

      let txHash = "";
      let blockHash = "";
      let blockNumber: number | null = null;
      let explorerUrl = "";

      if (RPC_URL && PRIVATE_KEY) {
        try {
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          let tx: any = null;
          let issuerKeyId = "";
          let issuerEcdsaAddr = "";
          let issuerSig = "";
          let pqcAlgorithm = "";
          let pqcSigB64 = "";
          let pqcSigHash = "";

          if (TRUST_REGISTRY_ADDRESS) {
            const v2Res = await anchorDocumentV2({
              adminClient: admin,
              contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
              provider,
              contractAddress: TRUST_REGISTRY_ADDRESS,
              kmsSecret: KMS_ENCRYPTION_KEY,
              docId: trackingId,
              orgId: orgRecord?.id || "platform",
              actorUserId: callerUserId,
              merkleRoot: contentHash,
              fileHash,
              contentHash,
              storageRef: "",
              totalChunks: 1,
              totalTokens: 0,
              docType: documentType,
            });
            tx = v2Res.tx;
            issuerKeyId = v2Res.keyIdLabel;
            issuerEcdsaAddr = v2Res.signerAddress;
            issuerSig = v2Res.ecdsaSignature;
            pqcAlgorithm = v2Res.pqcAlgorithm;
            pqcSigB64 = v2Res.pqcSignatureB64;
            pqcSigHash = v2Res.pqcSignatureHash;
          } else {
            tx = await new ethers.Contract(LEGACY_REGISTRY_ADDRESS, DOC_ABI, wallet).registerDocument(
              trackingId,
              contentHash,
              fileHash,
              "",
              "",
              1,
              documentType
            );
          }

          const receipt = await tx.wait();
          txHash = tx.hash;
          blockHash = receipt?.blockHash ?? "";
          blockNumber = receipt?.blockNumber ?? null;
          explorerUrl = `${EXPLORER}/tx/${tx.hash}`;

          await admin
            .from("verified_documents")
            .update({
              status: "anchored",
              document_state: "blockchain_anchored",
              anchor_status: "anchored",
              issuer_key_id: issuerKeyId,
              issuer_ecdsa_address: issuerEcdsaAddr,
              issuer_signature: issuerSig,
              pqc_algorithm: pqcAlgorithm,
              pqc_signature_b64: pqcSigB64,
              pqc_signature_hash: pqcSigHash,
              chain_tx_hash: txHash,
              chain_block_hash: blockHash,
              chain_block_number: blockNumber,
              chain_explorer_url: explorerUrl,
              chain_network: NETWORK,
              chain_contract_address: activeDocContract,
              anchored_at: new Date().toISOString(),
              last_updated: new Date().toISOString(),
            })
            .eq("id", docRow.id);
        } catch (chainErr) {
          console.warn("Gasless certificate relay error:", chainErr);
        }
      }

      const networkLabel = NETWORK === "arbitrumOne" ? "Arbitrum One" : NETWORK;
      const nowIso = new Date().toISOString();
      await admin.from("trust_verification_steps").insert([
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 1,
          step_name: `Issued by ${verifierLabel}`,
          status: "completed",
          verified_by: verifierLabel,
          notes: `Certificate ${trackingId} generated`,
          updated_at: nowIso,
        },
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 2,
          step_name: "Completed & Verified",
          status: "completed",
          verified_by: completedLabel,
          notes: orgRecord ? `Verified issuer: ${orgRecord.org_name} (${orgRecord.org_type})` : "Verified via Growhaz Trust",
          tx_hash: orgRecord?.onchain_profile_tx || "",
          updated_at: nowIso,
        },
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 3,
          step_name: txHash ? `Anchored on Public Blockchain (${networkLabel})` : "Recorded on Verification Ledger",
          status: "completed",
          verified_by: "Growhaz Gasless Relayer",
          notes: txHash ? `Block #${blockNumber ?? "confirmed"}` : "Ledger proof stored; awaiting on-chain signer",
          tx_hash: txHash,
          updated_at: nowIso,
        },
      ]);

      const verifyUrl = `${FRONTEND_BASE_URL}/verify/${encodeURIComponent(trackingId)}`;
      return json({
        success: true,
        documentId: docRow.id,
        trackingId,
        storageTier,
        verifyUrl,
        verifiedBy: verifierLabel,
        txHash,
        blockNumber,
        explorerUrl,
        contractAddress: activeDocContract,
        network: NETWORK,
        chargedCoins: priceCoins,
      });
    }

    // 4b. Bulk Issue Certificates (up to 2,000 via Render Backend bridge or direct batch)
    if (action === "bulk_issue_certificates") {
      if (!hasScope("issue")) {
        return json({ error: "API key lacks 'issue' permission" }, 403);
      }
      const orgId = String(body.orgId || callerOrg?.id || "").trim();
      const items = Array.isArray(body.items) ? body.items : [];
      const storageTier =
        String(body.storageTier || "hash_only").trim() === "onchain_storage"
          ? "onchain_storage"
          : "hash_only";

      if (items.length === 0) return json({ error: "items array is required" }, 400);
      if (items.length > 2000) return json({ error: "Maximum 2,000 certificates per batch" }, 400);

      let orgRecord = callerOrg;
      if (!orgRecord && orgId) {
        const { data: foundOrg } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("id", orgId)
          .maybeSingle();
        if (foundOrg && (await hasOrgRole(foundOrg.id, foundOrg.user_id, ["issuer"]))) {
          orgRecord = foundOrg;
        }
      }
      if (!orgRecord || orgRecord.status !== "verified") {
        return json({ error: "Verified organization required for bulk issuance" }, 403);
      }

      const bridged = await forwardToRenderBackend("/api/v1/certificates/bulk-issue", {
        orgId: orgRecord.id,
        userId: callerUserId,
        storageTier,
        items,
      });
      if (bridged && bridged.ok) {
        return json(bridged.data, bridged.status);
      }

      // Direct fallback for smaller batches when RENDER_BACKEND_URL is not configured
      const unitCost = storageTier === "onchain_storage" ? 299 : 99;
      const directResults: any[] = [];
      for (const item of items.slice(0, 100)) {
        const title = String(item.documentName || "").trim();
        if (!title) continue;
        const code =
          String(item.certificateCode || "").trim() ||
          `GHZ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
        const { error: payErr } = await admin.rpc("spend_user_coins", {
          p_user_id: callerUserId,
          p_amount: unitCost,
          p_description: `Bulk ${storageTier} cert (${code})`,
        });
        if (payErr) {
          directResults.push({ trackingId: code, status: "failed", error: payErr.message });
          break;
        }
        const verifier = String(item.issuedBy || orgRecord.org_name).trim();
        const completer = String(item.completedBy || verifier).trim();
        const payloadStr = JSON.stringify({ title, code, recipient: item.recipientName || "", verifier, completer });
        const fHash = await sha256Hex(payloadStr);
        const { data: ins } = await admin
          .from("verified_documents")
          .insert({
            user_id: callerUserId,
            org_id: orgRecord.id,
            document_name: title,
            document_type: String(item.documentType || "Certificate"),
            file_hash: fHash,
            content_hash: fHash,
            merkle_root: fHash,
            storage_path: `certificates/${callerUserId}/${code}.json`,
            tracking_id: code,
            verified_by: verifier,
            last_updated: new Date().toISOString(),
            anchor_cost_coins: unitCost,
            issuer_user_id: callerUserId,
            issuer_name: orgRecord.org_name,
            extracted_data: {
              certificate_id: code,
              issued_by: verifier,
              completed_by: completer,
              storage_tier: storageTier,
            },
            status: "pending",
            document_state: "submitted",
            anchor_status: "pending",
          })
          .select("id")
          .single();

        if (ins?.id) {
          await admin.from("trust_verification_steps").insert([
            {
              document_id: ins.id,
              org_id: orgRecord.id,
              step_order: 1,
              step_name: `Issued by ${verifier}`,
              status: "completed",
              verified_by: verifier,
              notes: `Recipient: ${item.recipientName || "N/A"}`,
            },
            {
              document_id: ins.id,
              org_id: orgRecord.id,
              step_order: 2,
              step_name: "Completed",
              status: "completed",
              verified_by: completer,
              notes: `Unique ID ${code}`,
            },
          ]);
        }

        directResults.push({
          trackingId: code,
          documentId: ins?.id,
          verifyUrl: `${FRONTEND_BASE_URL}/verify/${encodeURIComponent(code)}`,
          status: "submitted",
        });
      }

      return json({
        success: true,
        mode: "direct_fallback",
        processed: directResults.length,
        results: directResults,
      });
    }

    // 4c. Approve a Pending-Approval Document (distinct approver enforced)
    if (action === "approve_document") {
      if (!hasScope("approve")) {
        return json({ error: "API key lacks 'approve' permission" }, 403);
      }
      const documentId = String(body.documentId || "").trim();
      if (!documentId) return json({ error: "documentId is required" }, 400);

      const { data: doc } = await admin
        .from("verified_documents")
        .select("*")
        .eq("id", documentId)
        .maybeSingle();
      if (!doc) return json({ error: "Document not found" }, 404);

      if (doc.issuer_user_id && doc.issuer_user_id === callerUserId) {
        return json({ error: "Issuer cannot approve their own document" }, 403);
      }
      const orgId = String(doc.org_id || callerOrg?.id || "").trim();
      if (orgId) {
        const { data: orgRow } = await admin
          .from("trust_organizations")
          .select("user_id")
          .eq("id", orgId)
          .maybeSingle();
        const isApprover =
          (await hasOrgRole(orgId, orgRow?.user_id, ["approver"])) ||
          (await isUserAdmin(admin, callerUserId));
        if (!isApprover) {
          return json({ error: "Approver role required" }, 403);
        }
      }

      let approveTxHash = "";
      if (TRUST_REGISTRY_ADDRESS && RPC_URL && PRIVATE_KEY && doc.tracking_id) {
        const provider = new ethers.JsonRpcProvider(RPC_URL);
        const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
        const appRes = await approveDocumentV2({
          adminClient: admin,
          contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
          provider,
          contractAddress: TRUST_REGISTRY_ADDRESS,
          kmsSecret: KMS_ENCRYPTION_KEY,
          docId: doc.tracking_id,
          orgId: orgId || "platform",
          approverUserId: callerUserId,
        });
        await appRes.tx.wait();
        approveTxHash = appRes.tx.hash;
      }

      const nowIso = new Date().toISOString();
      await admin
        .from("verified_documents")
        .update({
          document_state: "approved",
          approved_by: callerUserId,
          approved_at: nowIso,
          last_updated: nowIso,
        })
        .eq("id", documentId);

      return json({
        success: true,
        documentId,
        documentState: "approved",
        approveTxHash,
        approvedAt: nowIso,
      });
    }

    // 5. Revoke an issued document/certificate (on-chain + database + audit step)
    if (action === "revoke_document") {
      if (!hasScope("revoke")) {
        return json({ error: "API key lacks 'revoke' permission" }, 403);
      }
      const documentId = String(body.documentId || "").trim();
      const reason = String(body.reason || "Revoked by issuer").trim();
      if (!documentId) return json({ error: "documentId is required" }, 400);

      const { data: doc } = await admin
        .from("verified_documents")
        .select("*")
        .eq("id", documentId)
        .maybeSingle();
      if (!doc) return json({ error: "Document not found" }, 404);

      const adminRole = await isUserAdmin(admin, callerUserId);
      const docOrgId = String(doc.org_id || callerOrg?.id || "").trim();
      const memberAuthorized = docOrgId
        ? await hasOrgRole(docOrgId, callerOrg?.user_id, ["revoker"])
        : false;
      const authorized = doc.user_id === callerUserId || memberAuthorized || adminRole;
      if (!authorized) return json({ error: "Unauthorized to revoke this document" }, 403);

      let revokeTxHash = "";
      if (TRUST_REGISTRY_ADDRESS && RPC_URL && PRIVATE_KEY && doc.tracking_id) {
        try {
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          const tx = await revokeDocumentV2({
            adminClient: admin,
            contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
            provider,
            contractAddress: TRUST_REGISTRY_ADDRESS,
            kmsSecret: KMS_ENCRYPTION_KEY,
            docId: doc.tracking_id,
            orgId: doc.org_id || callerOrg?.id || "platform",
            actorUserId: callerUserId,
            reason,
          });
          await tx.wait();
          revokeTxHash = tx.hash;
        } catch (chainErr) {
          console.warn("On-chain revoke warning:", chainErr);
        }
      }

      const nowIso = new Date().toISOString();
      await admin
        .from("verified_documents")
        .update({
          status: "revoked",
          document_state: "revoked",
          revoked_at: nowIso,
          revoke_reason: reason,
          last_updated: nowIso,
        })
        .eq("id", documentId);

      const { data: existingSteps } = await admin
        .from("trust_verification_steps")
        .select("step_order")
        .eq("document_id", documentId)
        .order("step_order", { ascending: false })
        .limit(1);
      const nextOrder = (existingSteps?.[0]?.step_order || 0) + 1;

      await admin.from("trust_verification_steps").insert({
        document_id: documentId,
        org_id: callerOrg?.id || doc.org_id || null,
        step_order: nextOrder,
        step_name: "Document Revoked",
        status: "revoked",
        verified_by: callerOrg?.org_name || "Issuer / Admin",
        notes: reason,
        tx_hash: revokeTxHash,
        updated_at: nowIso,
      });

      return json({
        success: true,
        documentId,
        status: "revoked",
        reason,
        revokeTxHash,
        revokedAt: nowIso,
      });
    }

    // 6. Append a custom process/verification step ("Issued", "Approved", "Completed", "Bought", "Delivered")
    if (action === "add_verification_step" || action === "add_process_step") {
      if (!hasScope("process")) {
        return json({ error: "API key lacks 'process' permission" }, 403);
      }
      const identifier = String(body.documentId || body.trackingId || "").trim();
      const stepName = String(body.stage || body.stepName || "").trim();
      const status = String(body.status || "completed").trim();
      const verifiedBy = String(body.actorName || body.verifiedBy || callerOrg?.org_name || "Authorized Verifier").trim();
      const actorRole = String(body.actorRole || "").trim();
      const notes = String(body.notes || "").trim();

      if (!identifier || !stepName) return json({ error: "documentId/trackingId and stage/stepName are required" }, 400);

      const doc = await resolveDocumentByIdentifier(admin, identifier);
      if (!doc) return json({ error: "Document not found" }, 404);
      if (doc.user_id !== callerUserId && (!callerOrg || doc.org_id !== callerOrg.id)) {
        return json({ error: "Unauthorized to update this document" }, 403);
      }

      if (callerOrg || doc.org_id) {
        const bridged = await forwardToRenderBackend(
          `/api/v1/processes/${encodeURIComponent(doc.tracking_id || doc.id)}/steps`,
          {
            orgId: callerOrg?.id || doc.org_id,
            userId: callerUserId,
            stage: stepName,
            actorName: verifiedBy,
            actorRole,
            status,
            notes,
          }
        );
        if (bridged && bridged.ok) {
          return json(bridged.data, bridged.status);
        }
      }

      const { data: existingSteps } = await admin
        .from("trust_verification_steps")
        .select("step_order")
        .eq("document_id", doc.id)
        .order("step_order", { ascending: false })
        .limit(1);
      const nextOrder = (existingSteps?.[0]?.step_order || 0) + 1;
      const nowIso = new Date().toISOString();

      let stepTxHash = "";
      if (TRUST_REGISTRY_ADDRESS && RPC_URL && PRIVATE_KEY && doc.tracking_id) {
        try {
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          const evHash = await sha256Hex(`${doc.tracking_id}|${stepName}|${verifiedBy}|${nowIso}`);
          const tx = await recordProcessStepV2({
            adminClient: admin,
            contract: new ethers.Contract(TRUST_REGISTRY_ADDRESS, TRUST_V2_ABI, wallet),
            provider,
            contractAddress: TRUST_REGISTRY_ADDRESS,
            kmsSecret: KMS_ENCRYPTION_KEY,
            docId: doc.tracking_id,
            orgId: doc.org_id || callerOrg?.id || "platform",
            actorUserId: callerUserId,
            stage: stepName,
            actorName: verifiedBy,
            actorRole: actorRole || "operator",
            evidenceHash: evHash,
            notes,
          });
          await tx.wait();
          stepTxHash = tx.hash;
        } catch (chainErr) {
          console.warn("Process step relay warning:", chainErr);
        }
      }

      const combinedNotes = [actorRole ? `Role: ${actorRole}` : "", notes].filter(Boolean).join(" • ");
      const { data: newStep, error: stepErr } = await admin
        .from("trust_verification_steps")
        .insert({
          document_id: doc.id,
          org_id: callerOrg?.id || doc.org_id || null,
          step_order: nextOrder,
          step_name: stepName,
          status,
          verified_by: verifiedBy,
          notes: combinedNotes,
          tx_hash: stepTxHash,
          updated_at: nowIso,
        })
        .select()
        .single();
      if (stepErr) return json({ error: stepErr.message }, 500);

      await admin
        .from("verified_documents")
        .update({ verified_by: verifiedBy, last_updated: nowIso })
        .eq("id", doc.id);

      return json({ success: true, step: newStep, txHash: stepTxHash, lastUpdated: nowIso });
    }

    return json({ error: "Unsupported action" }, 400);
  } catch (e) {
    console.error("org-trust-api error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
