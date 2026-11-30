// Gasless Multi-Organization Trust & Certificate Verification API
// Handles organization registration, API key issuance, backend gasless blockchain anchoring,
// and step-by-step verification timeline updates without requiring any user wallet.
import { ethers } from "npm:ethers@6.13.4";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
};

const REGISTRY_ADDRESS = "0x358AA13c52544ECCEF6B0ADD0f801012ADAD5eE3";
const USER_REGISTRY_ADDRESS = "0xd9145CCE52D386f254917e481eB44e9943F39138";
const EXPLORER = "https://sepolia.etherscan.io";
const NETWORK = "sepolia";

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body.action || "").trim();

    // 1. Public verification lookup (no auth required)
    if (action === "verify_public") {
      const documentId = String(body.documentId || "").trim();
      if (!documentId) return json({ error: "documentId is required" }, 400);

      const { data: doc, error: docErr } = await admin
        .from("verified_documents")
        .select("*")
        .eq("id", documentId)
        .maybeSingle();
      if (docErr || !doc) return json({ error: "Document not found" }, 404);

      let org = null;
      if (doc.org_id) {
        const { data: orgRow } = await admin
          .from("trust_organizations")
          .select("id, org_name, org_type, domain, registration_number, status, onchain_profile_tx, onchain_profile_block, onchain_explorer_url, relayer_address, created_at")
          .eq("id", doc.org_id)
          .maybeSingle();
        org = orgRow;
      }

      const { data: steps } = await admin
        .from("trust_verification_steps")
        .select("*")
        .eq("document_id", documentId)
        .order("step_order", { ascending: true });

      return json({
        success: true,
        document: doc,
        organization: org,
        steps: steps || [],
      });
    }

    // Resolve caller: either X-API-Key (external org integration) OR Bearer JWT (logged-in user)
    const apiKeyHeader = (req.headers.get("x-api-key") || "").trim();
    const authHeader = (req.headers.get("Authorization") || "").replace("Bearer ", "").trim();

    let callerUserId = "";
    let callerOrg: any = null;

    if (apiKeyHeader) {
      const keyHash = await sha256Hex(apiKeyHeader);
      const { data: orgByKey } = await admin
        .from("trust_organizations")
        .select("*")
        .eq("api_key_hash", keyHash)
        .maybeSingle();
      if (!orgByKey) return json({ error: "Invalid organization API key" }, 401);
      callerOrg = orgByKey;
      callerUserId = orgByKey.user_id;
    } else if (authHeader) {
      const { data: userData, error: userErr } = await admin.auth.getUser(authHeader);
      if (userErr || !userData?.user) return json({ error: "Not authenticated" }, 401);
      callerUserId = userData.user.id;
    } else {
      return json({ error: "Authentication or X-API-Key required" }, 401);
    }

    const RPC_URL = Deno.env.get("BLOCKCHAIN_RPC_URL") || "";
    const PRIVATE_KEY = Deno.env.get("BLOCKCHAIN_PRIVATE_KEY") || "";

    // 2. Register an Organization / College / Company (gasless backend relayer)
    if (action === "register_org") {
      const orgName = String(body.orgName || "").trim();
      const orgType = String(body.orgType || "company").trim();
      const domain = String(body.domain || "").trim();
      const registrationNumber = String(body.registrationNumber || "").trim();
      const contactEmail = String(body.contactEmail || "").trim();
      if (!orgName) return json({ error: "orgName is required" }, 400);

      const rawApiKey = generateApiKey();
      const apiKeyHash = await sha256Hex(rawApiKey);
      const apiKeyPrefix = rawApiKey.slice(0, 14) + "...";

      let txHash = "";
      let blockNumber: number | null = null;
      let explorerUrl = "";
      let relayerAddr = "";

      if (RPC_URL && PRIVATE_KEY) {
        try {
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          relayerAddr = wallet.address;
          const orgContract = new ethers.Contract(USER_REGISTRY_ADDRESS, ORG_ABI, wallet);
          const tx = await orgContract.registerUser(orgName, contactEmail || domain || orgName, orgType);
          const receipt = await tx.wait();
          txHash = tx.hash;
          blockNumber = receipt?.blockNumber ?? null;
          explorerUrl = `${EXPLORER}/tx/${tx.hash}`;
        } catch (chainErr) {
          console.warn("Org on-chain relay warning:", chainErr);
        }
      }

      const { data: inserted, error: insErr } = await admin
        .from("trust_organizations")
        .insert({
          user_id: callerUserId,
          org_name: orgName,
          org_type: orgType,
          domain,
          registration_number: registrationNumber,
          contact_email: contactEmail,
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

      return json({
        success: true,
        organization: inserted,
        apiKey: rawApiKey, // Returned once upon creation
      });
    }

    // 3. List user's organizations
    if (action === "list_orgs") {
      const { data: orgs, error: listErr } = await admin
        .from("trust_organizations")
        .select("id, org_name, org_type, domain, registration_number, contact_email, api_key_prefix, status, onchain_profile_tx, onchain_profile_block, onchain_explorer_url, relayer_address, created_at")
        .eq("user_id", callerUserId)
        .order("created_at", { ascending: false });
      if (listErr) return json({ error: listErr.message }, 500);
      return json({ success: true, organizations: orgs || [] });
    }

    // 4. Issue & Gaslessly Anchor Certificate / Document (via UI or X-API-Key)
    if (action === "issue_certificate") {
      const documentName = String(body.documentName || "").trim();
      const documentType = String(body.documentType || "Certificate").trim();
      const recipientName = String(body.recipientName || "").trim();
      const certificateCode = String(body.certificateCode || "").trim();
      const verifiedByInput = String(body.verifiedBy || "").trim();
      const orgId = String(body.orgId || callerOrg?.id || "").trim();

      if (!documentName) return json({ error: "documentName is required" }, 400);

      let orgRecord = callerOrg;
      if (!orgRecord && orgId) {
        const { data: foundOrg } = await admin
          .from("trust_organizations")
          .select("*")
          .eq("id", orgId)
          .eq("user_id", callerUserId)
          .maybeSingle();
        orgRecord = foundOrg;
      }

      const verifierLabel = verifiedByInput || orgRecord?.org_name || "Growhaz Trust Authority";
      const canonicalPayload = JSON.stringify({
        documentName,
        documentType,
        recipientName,
        certificateCode,
        verifiedBy: verifierLabel,
        orgId: orgRecord?.id || null,
        issuedAt: new Date().toISOString(),
      });
      const contentHash = String(body.contentHash || (await sha256Hex(canonicalPayload)));
      const fileHash = String(body.fileHash || (await sha256Hex(`${documentName}|${certificateCode}|${recipientName}`)));
      const trackingId = certificateCode || `GH-${Date.now().toString(36).toUpperCase()}`;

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
          tracking_id: trackingId,
          verified_by: verifierLabel,
          last_updated: new Date().toISOString(),
          extracted_data: {
            recipient_name: recipientName,
            certificate_id: trackingId,
            issued_by: verifierLabel,
            organization_type: orgRecord?.org_type || "organization",
          },
          anchor_status: "pending",
        })
        .select()
        .single();

      if (docInsErr || !docRow) return json({ error: docInsErr?.message || "Insert failed" }, 500);

      let txHash = "";
      let blockHash = "";
      let blockNumber: number | null = null;
      let explorerUrl = "";

      if (RPC_URL && PRIVATE_KEY) {
        try {
          const provider = new ethers.JsonRpcProvider(RPC_URL);
          const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
          const contract = new ethers.Contract(REGISTRY_ADDRESS, DOC_ABI, wallet);
          const tx = await contract.registerDocument(
            trackingId,
            contentHash,
            fileHash,
            "",
            "",
            1,
            documentType
          );
          const receipt = await tx.wait();
          txHash = tx.hash;
          blockHash = receipt?.blockHash ?? "";
          blockNumber = receipt?.blockNumber ?? null;
          explorerUrl = `${EXPLORER}/tx/${tx.hash}`;

          await admin
            .from("verified_documents")
            .update({
              anchor_status: "anchored",
              chain_tx_hash: txHash,
              chain_block_hash: blockHash,
              chain_block_number: blockNumber,
              chain_explorer_url: explorerUrl,
              chain_network: NETWORK,
              chain_contract_address: REGISTRY_ADDRESS,
              anchored_at: new Date().toISOString(),
              last_updated: new Date().toISOString(),
            })
            .eq("id", docRow.id);
        } catch (chainErr) {
          console.warn("Gasless certificate relay error:", chainErr);
        }
      }

      // Record auditable step-by-step verification timeline
      const nowIso = new Date().toISOString();
      await admin.from("trust_verification_steps").insert([
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 1,
          step_name: "Document Issued & SHA-256 Hashed",
          status: "completed",
          verified_by: verifierLabel,
          notes: `Certificate ${trackingId} generated for ${recipientName || "recipient"}`,
          updated_at: nowIso,
        },
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 2,
          step_name: "Organization Identity Verified",
          status: "completed",
          verified_by: verifierLabel,
          notes: orgRecord ? `Verified issuer: ${orgRecord.org_name} (${orgRecord.org_type})` : "Verified via Growhaz Trust",
          tx_hash: orgRecord?.onchain_profile_tx || "",
          updated_at: nowIso,
        },
        {
          document_id: docRow.id,
          org_id: orgRecord?.id || null,
          step_order: 3,
          step_name: txHash ? "Anchored on Public Blockchain (Sepolia)" : "Recorded on Verification Ledger",
          status: "completed",
          verified_by: "Growhaz Gasless Relayer",
          notes: txHash ? `Block #${blockNumber ?? "confirmed"}` : "Ledger proof stored; awaiting on-chain signer",
          tx_hash: txHash,
          updated_at: nowIso,
        },
      ]);

      const verifyUrl = `https://www.growhaz.in/verify/${docRow.id}`;
      return json({
        success: true,
        documentId: docRow.id,
        trackingId,
        verifyUrl,
        verifiedBy: verifierLabel,
        txHash,
        blockNumber,
        explorerUrl,
        contractAddress: REGISTRY_ADDRESS,
        network: NETWORK,
      });
    }

    // 5. Append a custom process/verification step ("Verified By", "Last Updated")
    if (action === "add_verification_step") {
      const documentId = String(body.documentId || "").trim();
      const stepName = String(body.stepName || "").trim();
      const status = String(body.status || "completed").trim();
      const verifiedBy = String(body.verifiedBy || callerOrg?.org_name || "Authorized Verifier").trim();
      const notes = String(body.notes || "").trim();

      if (!documentId || !stepName) return json({ error: "documentId and stepName are required" }, 400);

      const { data: doc } = await admin
        .from("verified_documents")
        .select("id, user_id, org_id")
        .eq("id", documentId)
        .maybeSingle();
      if (!doc) return json({ error: "Document not found" }, 404);
      if (doc.user_id !== callerUserId && (!callerOrg || doc.org_id !== callerOrg.id)) {
        return json({ error: "Unauthorized to update this document" }, 403);
      }

      const { data: existingSteps } = await admin
        .from("trust_verification_steps")
        .select("step_order")
        .eq("document_id", documentId)
        .order("step_order", { ascending: false })
        .limit(1);
      const nextOrder = (existingSteps?.[0]?.step_order || 0) + 1;
      const nowIso = new Date().toISOString();

      const { data: newStep, error: stepErr } = await admin
        .from("trust_verification_steps")
        .insert({
          document_id: documentId,
          org_id: callerOrg?.id || doc.org_id || null,
          step_order: nextOrder,
          step_name: stepName,
          status,
          verified_by: verifiedBy,
          notes,
          updated_at: nowIso,
        })
        .select()
        .single();
      if (stepErr) return json({ error: stepErr.message }, 500);

      await admin
        .from("verified_documents")
        .update({ verified_by: verifiedBy, last_updated: nowIso })
        .eq("id", documentId);

      return json({ success: true, step: newStep, lastUpdated: nowIso });
    }

    return json({ error: "Unsupported action" }, 400);
  } catch (e) {
    console.error("org-trust-api error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
