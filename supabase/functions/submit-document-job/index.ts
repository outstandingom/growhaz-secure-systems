// Edge Function: accepts multipart file upload (PDF, PNG, JPEG, DOCX, CSV, TXT, etc.),
// charges coins on issue mode, stores file in Supabase Storage, creates document_jobs row,
// and dispatches the GitHub Actions server-side verification/anchoring workflow.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB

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

function sanitizeFileName(name: string): string {
  return (name || "document")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  let callerUserId = "";
  let callerOrgId: string | null = null;
  let chargedCoins = 0;
  const jobId = crypto.randomUUID();

  try {
    // Authenticate via X-API-Key OR Bearer JWT
    const apiKeyHeader = (req.headers.get("x-api-key") || "").trim();
    const authHeader = (req.headers.get("Authorization") || "").replace("Bearer ", "").trim();

    if (apiKeyHeader) {
      const keyHash = await sha256Hex(apiKeyHeader);
      const { data: orgByKey } = await admin
        .from("trust_organizations")
        .select("id, user_id, status, pricing_tier, price_per_document")
        .eq("api_key_hash", keyHash)
        .maybeSingle();
      if (!orgByKey) return json({ error: "Invalid organization API key" }, 401);
      if (orgByKey.status !== "verified") {
        return json({ error: `Organization is ${orgByKey.status} and awaiting approval` }, 403);
      }
      callerOrgId = orgByKey.id;
      callerUserId = orgByKey.user_id;
    } else if (authHeader) {
      const { data: userData, error: userErr } = await admin.auth.getUser(authHeader);
      if (userErr || !userData?.user) return json({ error: "Not authenticated" }, 401);
      callerUserId = userData.user.id;
    } else {
      return json({ error: "Authentication or X-API-Key required" }, 401);
    }

    const form = await req.formData();
    const fileEntry = form.get("file");
    if (!(fileEntry instanceof File)) {
      return json({ error: "file is required in multipart/form-data" }, 400);
    }
    if (fileEntry.size === 0) {
      return json({ error: "Uploaded file is empty" }, 400);
    }
    if (fileEntry.size > MAX_FILE_BYTES) {
      return json({ error: "File exceeds 20 MB limit" }, 400);
    }

    const mode = String(form.get("mode") || "verify").trim().toLowerCase();
    if (mode !== "issue" && mode !== "verify") {
      return json({ error: "mode must be 'issue' or 'verify'" }, 400);
    }

    const requestedOrgId = String(form.get("orgId") || "").trim();
    let pricingTier = "standard";
    if (!callerOrgId && requestedOrgId) {
      const { data: ownedOrg } = await admin
        .from("trust_organizations")
        .select("id, status, pricing_tier")
        .eq("id", requestedOrgId)
        .eq("user_id", callerUserId)
        .maybeSingle();
      if (!ownedOrg) return json({ error: "Organization not found" }, 404);
      if (ownedOrg.status !== "verified") {
        return json({ error: `Organization is ${ownedOrg.status} and awaiting admin approval` }, 403);
      }
      callerOrgId = ownedOrg.id;
      pricingTier = ownedOrg.pricing_tier || "standard";
    } else if (!callerOrgId) {
      const { data: userOrg } = await admin
        .from("trust_organizations")
        .select("id, pricing_tier")
        .eq("user_id", callerUserId)
        .eq("status", "verified")
        .order("price_per_document", { ascending: true })
        .limit(1)
        .maybeSingle();
      if (userOrg) {
        callerOrgId = userOrg.id;
        pricingTier = userOrg.pricing_tier || "standard";
      }
    } else {
      const { data: apiOrg } = await admin
        .from("trust_organizations")
        .select("pricing_tier")
        .eq("id", callerOrgId)
        .maybeSingle();
      if (apiOrg?.pricing_tier) pricingTier = apiOrg.pricing_tier;
    }

    const trackingId = String(form.get("trackingId") || "").trim();
    const anchorOnBlockchain = String(form.get("anchorOnBlockchain") || "false").trim().toLowerCase() === "true";
    const anchorProcessOnBlockchain =
      String(form.get("anchorProcessOnBlockchain") || "false").trim().toLowerCase() === "true";
    let issueCost = anchorOnBlockchain ? Number(Deno.env.get("ANCHOR_PRICE_COINS") || "99") : 0;

    if (mode === "issue" && anchorOnBlockchain) {
      const { data: rpcPrice, error: priceErr } = await admin.rpc("get_document_price_coins", {
        p_user_id: callerUserId,
        p_org_id: callerOrgId,
      });
      if (!priceErr && typeof rpcPrice === "number" && rpcPrice >= 0) {
        issueCost = rpcPrice;
      }
    }

    // Charge coins server-side only when issuing with optional blockchain anchoring
    if (mode === "issue" && anchorOnBlockchain && issueCost > 0) {
      const { error: payErr } = await admin.rpc("spend_user_coins", {
        p_user_id: callerUserId,
        p_amount: issueCost,
        p_description: `Server-side document anchoring (${pricingTier}): ${fileEntry.name}`,
      });
      if (payErr) {
        return json({ error: payErr.message || "Insufficient coins" }, 402);
      }
      chargedCoins = issueCost;
    }

    const safeName = sanitizeFileName(fileEntry.name);
    const storagePath = `jobs/${callerUserId}/${jobId}/${safeName}`;
    const fileBuffer = await fileEntry.arrayBuffer();

    const { error: uploadErr } = await admin.storage
      .from("verified-documents")
      .upload(storagePath, fileBuffer, {
        contentType: fileEntry.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Storage upload failed: ${uploadErr.message}`);
    }

    const { error: jobErr } = await admin.from("document_jobs").insert({
      id: jobId,
      user_id: callerUserId,
      org_id: callerOrgId,
      mode,
      status: "queued",
      file_name: fileEntry.name,
      mime_type: fileEntry.type || "",
      storage_path: storagePath,
      tracking_id: trackingId,
      anchor_on_blockchain: anchorOnBlockchain,
      anchor_process_on_blockchain: anchorProcessOnBlockchain,
      pricing_tier: pricingTier,
      coins_charged: chargedCoins,
    });

    if (jobErr) {
      throw new Error(`Job insert failed: ${jobErr.message}`);
    }

    const githubToken =
      Deno.env.get("GITHUB_TOKEN_PAT") || Deno.env.get("GITHUB_TOKEN");
    const githubRepo =
      Deno.env.get("GITHUB_REPO2") ||
      Deno.env.get("GITHUB_REPO1") ||
      Deno.env.get("GITHUB_REPO") ||
      "outstandingom/growhaz-secure-systems";
    const githubRef = Deno.env.get("GITHUB_REF") || "main";

    if (!githubToken) {
      throw new Error("GITHUB_TOKEN_PAT (or GITHUB_TOKEN) not configured on server");
    }

    const ghUrl = `https://api.github.com/repos/${githubRepo}/actions/workflows/document-verification.yml/dispatches`;
    const ghResp = await fetch(ghUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ref: githubRef,
        inputs: {
          job_id: jobId,
          mode,
        },
      }),
    });

    if (!ghResp.ok) {
      const errText = await ghResp.text();
      throw new Error(`GitHub Actions dispatch failed (${ghResp.status}): ${errText}`);
    }

    return json({
      success: true,
      job_id: jobId,
      status: "queued",
      mode,
      pricing_tier: pricingTier,
      coins_charged: chargedCoins,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("submit-document-job error:", msg);

    if (chargedCoins > 0 && callerUserId) {
      try {
        await admin.rpc("update_coin_balance", {
          p_user_id: callerUserId,
          p_amount: chargedCoins,
          p_type: "refund",
          p_description: "Refund: server-side document job dispatch failed",
          p_reference_id: jobId,
          p_razorpay_payment_id: null,
          p_razorpay_order_id: null,
        });
      } catch (refErr) {
        console.error("Coin refund error:", refErr);
      }
    }

    try {
      await admin
        .from("document_jobs")
        .update({ status: "failed", error_message: msg })
        .eq("id", jobId);
    } catch {
      // job row may not have been inserted yet
    }

    return json({ error: msg }, 500);
  }
});
