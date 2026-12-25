// Edge Function: Database-First Document Issue & Verification with Word-Level SHA-256 Matching
// Works 100% WITHOUT blockchain RPC; supports optional blockchain anchoring when requested.
// Supports JSON fast-path (pre-extracted text from Mobile App / Browser / Self-Hosted OCR)
// and multipart/form-data upload (calls SELF_HOSTED_OCR_URL if configured or decodes text files).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function sha256HexBytes(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256HexText(text: string): Promise<string> {
  return sha256HexBytes(new TextEncoder().encode(text));
}

async function leafDigestHex(chunk: string): Promise<string> {
  const raw = new TextEncoder().encode(chunk);
  const prefixed = new Uint8Array(raw.length + 1);
  prefixed[0] = 0x00;
  prefixed.set(raw, 1);
  return sha256HexBytes(prefixed);
}

async function parentDigestHex(leftHex: string, rightHex: string): Promise<string> {
  const toBytes = (h: string) => {
    const clean = h.replace(/^0x/i, "");
    const out = new Uint8Array(clean.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    return out;
  };
  const l = toBytes(leftHex);
  const r = toBytes(rightHex);
  const buf = new Uint8Array(1 + l.length + r.length);
  buf[0] = 0x01;
  buf.set(l, 1);
  buf.set(r, 1 + l.length);
  return sha256HexBytes(buf);
}

function normalizeForMerkle(text: string): string {
  return (text || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\u0900-\u097Fa-z0-9_\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(normalized: string): string[] {
  return normalized ? normalized.split(" ").filter(Boolean) : [];
}

function detectDocumentType(text: string): string {
  const t = (text || "").toLowerCase();
  if (t.includes("transaction") || t.includes("utr") || t.includes("debited") || t.includes("bank statement")) {
    return "financial_document";
  }
  if (t.includes("aadhaar") || t.includes("government of india") || t.includes("passport") || t.includes("आधार")) {
    return "identity_document";
  }
  if (t.includes("invoice") || t.includes("gst") || t.includes("bill to")) {
    return "invoice";
  }
  if (t.includes("degree") || t.includes("diploma") || t.includes("university") || t.includes("certificate")) {
    return "certificate";
  }
  if (t.includes("registry") || t.includes("रजिस्ट्री")) {
    return "land_registry";
  }
  return "document";
}

function extractCriticalFields(text: string) {
  const src = text || "";
  const named_fields: Record<string, string> = {};
  const patterns: [string, RegExp][] = [
    ["name", /(?:student\s*name|recipient\s*name|candidate\s*name|full\s*name|name)\s*[:\-]\s*([^\n\r,;]{2,80})/i],
    ["id_number", /(?:roll\s*no\.?|reg(?:istration)?\s*no\.?|enrollment\s*no\.?|certificate\s*id|doc(?:ument)?\s*id|id\s*no\.?|tracking\s*id)\s*[:\-]\s*([A-Za-z0-9\-_/]{3,40})/i],
    ["institution", /(?:institution|university|college|institute|issued\s*by|organization)\s*[:\-]\s*([^\n\r,;]{2,100})/i],
    ["degree", /(?:degree|course|program|qualification|title)\s*[:\-]\s*([^\n\r,;]{2,80})/i],
    ["date", /(?:issue\s*date|issued\s*on|date\s*of\s*issue|date)\s*[:\-]\s*([^\n\r,;]{4,40})/i],
    ["amount", /(?:total\s*amount|amount|grand\s*total|net\s*payable|fees?)\s*[:\-]\s*([^\n\r,;]{1,40})/i],
  ];
  for (const [k, re] of patterns) {
    const m = src.match(re);
    if (m?.[1]) named_fields[k] = m[1].replace(/\s+/g, " ").trim().replace(/^[.:\-]+|[.:\-]+$/g, "").toLowerCase();
  }
  const emails = Array.from(new Set((src.match(/\b[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}\b/g) || []).map((s) => s.toLowerCase()))).sort();
  const dates = Array.from(new Set((src.match(/\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/g) || []).map((s) => s.toLowerCase()))).sort();
  const codes = Array.from(new Set((src.match(/\b(?=[A-Za-z0-9\-_/]*\d)[A-Za-z0-9][A-Za-z0-9\-_/]{3,}\b/g) || []).map((s) => s.toLowerCase()))).sort();
  const numbers = Array.from(new Set((src.match(/\b\d+(?:[.,]\d+)?\b/g) || []).map((s) => s.replace(/,/g, "")))).sort();
  return { named_fields, emails, dates, codes, numbers };
}

async function buildFingerprint(rawText: string, fileHashInput: string) {
  const normalized_text = normalizeForMerkle(rawText);
  const tokens = tokenize(normalized_text);
  const word_hashes = await Promise.all(
    tokens.map(async (tok, i) => ({ i, h: await sha256HexText(tok) }))
  );

  // Chunks of 100 tokens with domain-separated Merkle tree
  const chunks: string[] = [];
  for (let i = 0; i < tokens.length; i += 100) chunks.push(tokens.slice(i, i + 100).join(" "));
  const leafHexes = await Promise.all(chunks.map((c) => leafDigestHex(c)));
  const chunk_hashes = leafHexes.map((hash, index) => ({ index, hash }));

  let merkle_root = "";
  if (leafHexes.length > 0) {
    let cur = [...leafHexes];
    while (cur.length > 1) {
      const next: string[] = [];
      for (let i = 0; i < cur.length; i += 2) {
        next.push(await parentDigestHex(cur[i], cur[i + 1] || cur[i]));
      }
      cur = next;
    }
    merkle_root = cur[0];
  }

  // Sliding shingles
  const k = tokens.length < 10 ? 2 : 3;
  const shingleSet = new Set<string>();
  if (tokens.length > 0 && tokens.length < k) {
    shingleSet.add(await sha256HexText(tokens.join(" ")));
  } else {
    for (let i = 0; i <= tokens.length - k; i++) {
      shingleSet.add(await sha256HexText(tokens.slice(i, i + k).join(" ")));
    }
  }
  const shingle_hashes = Array.from(shingleSet);
  const content_hash = normalized_text ? await sha256HexText(normalized_text) : "";
  const critical_fields = extractCriticalFields(rawText);

  return {
    file_hash: fileHashInput,
    content_hash,
    merkle_root,
    normalized_text,
    tokens,
    word_hashes,
    word_count: tokens.length,
    chunk_hashes,
    shingle_hashes,
    critical_fields,
    total_chunks: chunks.length,
    total_tokens: tokens.length,
  };
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 100;
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return (inter / (a.size + b.size - inter)) * 100;
}

function charNgrams(text: string, n = 3): Set<string> {
  const s = new Set<string>();
  if (!text) return s;
  if (text.length < n) {
    s.add(text);
    return s;
  }
  for (let i = 0; i <= text.length - n; i++) s.add(text.slice(i, i + n));
  return s;
}

function tokenF1(a: string[], b: string[]): number {
  if (!a.length && !b.length) return 100;
  if (!a.length || !b.length) return 0;
  const ca = new Map<string, number>();
  for (const t of a) ca.set(t, (ca.get(t) || 0) + 1);
  let overlap = 0;
  for (const t of b) {
    const cnt = ca.get(t) || 0;
    if (cnt > 0) {
      overlap++;
      ca.set(t, cnt - 1);
    }
  }
  if (!overlap) return 0;
  const p = overlap / a.length;
  const r = overlap / b.length;
  return (2 * p * r / (p + r)) * 100;
}

function scoreWordHashes(regHashes: string[], upHashes: string[]) {
  const expected_word_count = regHashes.length;
  const uploaded_word_count = upHashes.length;
  if (!expected_word_count && !uploaded_word_count) {
    return {
      word_hash_match_percent: 100,
      word_hash_sequence_percent: 100,
      matched_word_count: 0,
      expected_word_count: 0,
      uploaded_word_count: 0,
      missing_word_count: 0,
      added_word_count: 0,
    };
  }
  if (!expected_word_count || !uploaded_word_count) {
    return {
      word_hash_match_percent: 0,
      word_hash_sequence_percent: 0,
      matched_word_count: 0,
      expected_word_count,
      uploaded_word_count,
      missing_word_count: expected_word_count,
      added_word_count: uploaded_word_count,
    };
  }
  const counts = new Map<string, number>();
  for (const h of regHashes) counts.set(h, (counts.get(h) || 0) + 1);
  let matched_word_count = 0;
  for (const h of upHashes) {
    const c = counts.get(h) || 0;
    if (c > 0) {
      matched_word_count++;
      counts.set(h, c - 1);
    }
  }
  const p = matched_word_count / uploaded_word_count;
  const r = matched_word_count / expected_word_count;
  const f1 = p + r > 0 ? (2 * p * r / (p + r)) * 100 : 0;

  // Positional exact-order ratio
  const minLen = Math.min(expected_word_count, uploaded_word_count);
  let exactPos = 0;
  for (let i = 0; i < minLen; i++) if (regHashes[i] === upHashes[i]) exactPos++;
  const seq = (exactPos / Math.max(expected_word_count, uploaded_word_count)) * 100;

  return {
    word_hash_match_percent: Number(f1.toFixed(2)),
    word_hash_sequence_percent: Number(seq.toFixed(2)),
    matched_word_count,
    expected_word_count,
    uploaded_word_count,
    missing_word_count: Math.max(0, expected_word_count - matched_word_count),
    added_word_count: Math.max(0, uploaded_word_count - matched_word_count),
  };
}

function computeWordDiffs(regTokens: string[], upTokens: string[], limit = 12) {
  const diffs: { type: string; expected: string; actual: string }[] = [];
  const max = Math.max(regTokens.length, upTokens.length);
  for (let i = 0; i < max && diffs.length < limit; i++) {
    const e = regTokens[i];
    const a = upTokens[i];
    if (e === a) continue;
    if (e !== undefined && a !== undefined) diffs.push({ type: "replace", expected: e, actual: a });
    else if (e !== undefined) diffs.push({ type: "delete", expected: e, actual: "" });
    else diffs.push({ type: "insert", expected: "", actual: a || "" });
  }
  return diffs;
}

function compareCriticalFields(regCrit: any, upCrit: any): { mismatch: boolean; mismatched: string[] } {
  const mismatched: string[] = [];
  const regNamed = regCrit?.named_fields || {};
  const upNamed = upCrit?.named_fields || {};
  for (const [k, rv] of Object.entries(regNamed)) {
    if (k in upNamed && String(upNamed[k]) !== String(rv)) {
      mismatched.push(`${k}: expected '${rv}', got '${upNamed[k]}'`);
    }
  }
  for (const group of ["codes", "dates", "emails"]) {
    const rSet = new Set<string>(regCrit?.[group] || []);
    const uSet = new Set<string>(upCrit?.[group] || []);
    if (rSet.size > 0) {
      const missing = Array.from(rSet).filter((x) => !uSet.has(x));
      const added = Array.from(uSet).filter((x) => !rSet.has(x));
      if (missing.length || added.length) {
        mismatched.push(`${group}: missing=[${missing.slice(0, 3).join(",")}] added=[${added.slice(0, 3).join(",")}]`);
      }
    }
  }
  return { mismatch: mismatched.length > 0, mismatched };
}

async function callSelfHostedOcr(file: File, ocrUrl: string): Promise<{ text: string; model: string }> {
  const apiKey = (Deno.env.get("SELF_HOSTED_OCR_API_KEY") || "").trim();
  const modelName = (Deno.env.get("SELF_HOSTED_OCR_MODEL") || "ocr-1").trim();
  const fmt = (Deno.env.get("SELF_HOSTED_OCR_FORMAT") || "auto").trim().toLowerCase();
  const useOpenAi = fmt === "openai" || (fmt === "auto" && ocrUrl.replace(/\/+$/, "").endsWith("/chat/completions"));
  const headers: Record<string, string> = {};
  if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;

  if (useOpenAi) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin);
    const resp = await fetch(ocrUrl, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: modelName,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: "Extract ALL readable text verbatim from this document image." },
              { type: "image_url", image_url: { url: `data:${file.type || "image/png"};base64,${b64}` } },
            ],
          },
        ],
      }),
    });
    if (!resp.ok) throw new Error(`Self-hosted OCR failed (${resp.status})`);
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content || data?.text || "";
    return { text: String(content).trim(), model: `self-hosted:${modelName}` };
  }

  const fd = new FormData();
  fd.append("file", file);
  fd.append("model", modelName);
  const resp = await fetch(ocrUrl, { method: "POST", headers, body: fd });
  if (!resp.ok) throw new Error(`Self-hosted OCR failed (${resp.status})`);
  const ctype = (resp.headers.get("content-type") || "").toLowerCase();
  if (ctype.includes("application/json")) {
    const data = await resp.json();
    const text = data?.text || data?.markdown || data?.content || data?.result || data?.data?.text || "";
    return { text: String(text).trim(), model: `self-hosted:${modelName}` };
  }
  return { text: (await resp.text()).trim(), model: `self-hosted:${modelName}` };
}

function generateTrackingId(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
  const d = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `GHZ-${d}-${hex}`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
  const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(SUPABASE_URL, SERVICE_KEY);

  try {
    // Authenticate via X-API-Key OR Bearer JWT
    const apiKeyHeader = (req.headers.get("x-api-key") || "").trim();
    const authHeader = (req.headers.get("Authorization") || "").replace("Bearer ", "").trim();
    let callerUserId = "";
    let callerOrgId: string | null = null;

    if (apiKeyHeader) {
      const keyHash = await sha256HexText(apiKeyHeader);
      const { data: orgByKey } = await admin
        .from("trust_organizations")
        .select("id, user_id, status")
        .eq("api_key_hash", keyHash)
        .maybeSingle();
      if (!orgByKey) return json({ error: "Invalid organization API key" }, 401);
      if (orgByKey.status !== "verified") return json({ error: "Organization awaiting approval" }, 403);
      callerOrgId = orgByKey.id;
      callerUserId = orgByKey.user_id;
    } else if (authHeader) {
      const { data: userData, error: userErr } = await admin.auth.getUser(authHeader);
      if (userErr || !userData?.user) return json({ error: "Not authenticated" }, 401);
      callerUserId = userData.user.id;
    } else {
      return json({ error: "Authentication or X-API-Key required" }, 401);
    }

    const contentType = (req.headers.get("content-type") || "").toLowerCase();
    let mode = "verify";
    let fileName = "document";
    let rawText = "";
    let fileHash = "";
    let trackingId = "";
    let ocrModel = "client-extracted";
    let anchorOnBlockchain = false;
    let anchorProcessOnBlockchain = false;

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      mode = String(form.get("mode") || "verify").trim().toLowerCase();
      trackingId = String(form.get("trackingId") || "").trim();
      anchorOnBlockchain = String(form.get("anchorOnBlockchain") || "false") === "true";
      anchorProcessOnBlockchain = String(form.get("anchorProcessOnBlockchain") || "false") === "true";
      const fileEntry = form.get("file");
      if (!(fileEntry instanceof File)) return json({ error: "file is required" }, 400);
      fileName = fileEntry.name || "document";
      const buf = new Uint8Array(await fileEntry.arrayBuffer());
      fileHash = await sha256HexBytes(buf);

      const providedText = String(form.get("extractedText") || "").trim();
      if (providedText) {
        rawText = providedText;
        ocrModel = String(form.get("ocrModel") || "client-extracted");
      } else {
        const ocrUrl = String(form.get("ocrUrl") || Deno.env.get("SELF_HOSTED_OCR_URL") || "").trim();
        if (ocrUrl) {
          const ocr = await callSelfHostedOcr(fileEntry, ocrUrl);
          rawText = ocr.text;
          ocrModel = ocr.model;
        } else if ((fileEntry.type || "").startsWith("text/") || /\.(txt|md|csv|json)$/i.test(fileName)) {
          rawText = new TextDecoder().decode(buf).trim();
          ocrModel = "text-decode";
        } else {
          return json({ error: "Provide extractedText or configure SELF_HOSTED_OCR_URL for binary/image OCR." }, 400);
        }
      }
    } else {
      const body = await req.json();
      mode = String(body.mode || "verify").trim().toLowerCase();
      fileName = String(body.fileName || "document").trim();
      rawText = String(body.extractedText || body.text || "").trim();
      fileHash = String(body.fileHash || "").trim().toLowerCase();
      trackingId = String(body.trackingId || "").trim();
      ocrModel = String(body.ocrModel || "self-hosted-ocr").trim();
      anchorOnBlockchain = Boolean(body.anchorOnBlockchain);
      anchorProcessOnBlockchain = Boolean(body.anchorProcessOnBlockchain);
      if (!fileHash) fileHash = await sha256HexText(rawText);
    }

    if (!rawText || rawText.length < 2) {
      return json({ error: "No readable text extracted from document" }, 400);
    }

    const fp = await buildFingerprint(rawText, fileHash);
    const docType = detectDocumentType(rawText);

    // ─── ISSUE MODE (Database-First, Optional Blockchain) ───
    if (mode === "issue") {
      const assignedTrackingId = trackingId || generateTrackingId();
      const extractedData: Record<string, unknown> = {
        ...fp.critical_fields.named_fields,
        certificate_id: assignedTrackingId,
        totalChunks: fp.total_chunks,
        totalTokens: fp.total_tokens,
        wordCount: fp.word_count,
        ocr_model: ocrModel,
      };

      const docPayload = {
        user_id: callerUserId,
        org_id: callerOrgId,
        document_name: fileName,
        document_type: docType,
        file_hash: fp.file_hash,
        content_hash: fp.content_hash,
        merkle_root: fp.merkle_root,
        normalized_text: fp.normalized_text,
        critical_fields: fp.critical_fields,
        chunk_hashes: fp.chunk_hashes,
        word_hashes: fp.word_hashes,
        shingle_hashes: fp.shingle_hashes,
        word_count: fp.word_count,
        anchor_on_blockchain: anchorOnBlockchain,
        anchor_process_on_blockchain: anchorProcessOnBlockchain,
        ocr_model: ocrModel,
        verification_score: null,
        score_breakdown: {
          issuance_mode: anchorOnBlockchain ? "blockchain_pending" : "database_ledger",
          file_hash_recorded: true,
          content_hash_recorded: true,
          merkle_root_recorded: true,
          word_hashes_recorded: true,
          word_count: fp.word_count,
        },
        extracted_data: extractedData,
        knowledge_graph: { nodes: Object.keys(extractedData), edges: [] },
        ai_validation: {
          status: "verified",
          explanation: anchorOnBlockchain
            ? "Stored in GrowHaz Database Ledger with optional blockchain anchoring queued."
            : "Extracted, word-hashed, and saved to GrowHaz Database Ledger (no blockchain required).",
        },
        status: anchorOnBlockchain ? "pending" : "verified",
        document_state: anchorOnBlockchain ? "submitted" : "verified_ledger",
        tracking_id: assignedTrackingId,
        anchor_status: anchorOnBlockchain ? "pending" : "offchain_db",
        last_updated: new Date().toISOString(),
      };

      const { data: inserted, error: insErr } = await admin
        .from("verified_documents")
        .insert(docPayload)
        .select("*")
        .single();

      if (insErr) throw new Error(insErr.message);

      // Optional non-blocking forward to Render blockchain backend if opted in
      let chainQueued = false;
      const backendUrl = (Deno.env.get("BLOCKCHAIN_BACKEND_URL") || "").trim();
      const backendSecret = (Deno.env.get("BLOCKCHAIN_BACKEND_SECRET") || "").trim();
      if (anchorOnBlockchain && backendUrl) {
        try {
          const resp = await fetch(`${backendUrl.replace(/\/+$/, "")}/api/anchor`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(backendSecret ? { "x-relayer-secret": backendSecret } : {}),
            },
            body: JSON.stringify({
              docId: assignedTrackingId,
              orgId: callerOrgId || "platform",
              fileHash: fp.file_hash,
              contentHash: fp.content_hash,
              merkleRoot: fp.merkle_root,
              anchorProcess: anchorProcessOnBlockchain,
            }),
          });
          chainQueued = resp.ok;
        } catch {
          chainQueued = false;
        }
      }

      try {
        await admin.from("trust_verification_steps").insert([
          {
            document_id: inserted.id,
            org_id: callerOrgId,
            step_order: 1,
            step_name: `Content Extracted (${ocrModel})`,
            status: "completed",
            verified_by: "GrowHaz DB-First Engine",
            notes: `Normalized ${fp.word_count} words into per-word SHA-256 hashes & ${fp.total_chunks} Merkle chunk(s).`,
          },
          {
            document_id: inserted.id,
            org_id: callerOrgId,
            step_order: 2,
            step_name: anchorOnBlockchain
              ? "Saved to Database Ledger (Blockchain Opt-In Queued)"
              : "Saved to GrowHaz Database Ledger",
            status: "completed",
            verified_by: "GrowHaz DB-First Engine",
            notes: `Tracking ID: ${assignedTrackingId}`,
          },
        ]);
      } catch {
        // non-fatal timeline insert
      }

      return json({
        document_id: inserted.id,
        document_type: docType,
        extracted_data: extractedData,
        knowledge_graph: docPayload.knowledge_graph,
        validation: {
          status: anchorOnBlockchain ? "submitted" : "verified",
          explanation: anchorOnBlockchain
            ? `Document saved to Database Ledger (${fp.word_count} word hashes). Optional blockchain anchoring ${chainQueued ? "queued" : "pending relayer"}.`
            : `Document saved to Database Ledger with ${fp.word_count} word hashes & Merkle root. Ready for instant verification.`,
        },
        file_hash: fp.file_hash,
        content_hash: fp.content_hash,
        tracking_id: assignedTrackingId,
        verification_mode: anchorOnBlockchain ? "blockchain_and_db" : "database_ledger",
        ocr_model: ocrModel,
        score_breakdown: docPayload.score_breakdown,
        match_tier: "ISSUED_DB_LEDGER",
        merkle: {
          cleanedText: fp.normalized_text,
          tokens: fp.tokens.slice(0, 100),
          chunks: [],
          chunkHashes: fp.chunk_hashes,
          merkleRoot: fp.merkle_root,
          totalTokens: fp.total_tokens,
          totalChunks: fp.total_chunks,
          tree: [],
        },
      });
    }

    // ─── VERIFY MODE (Database-First + Word-Hash Matching) ───
    let candidates: any[] = [];
    if (trackingId) {
      const { data } = await admin.from("verified_documents").select("*").eq("tracking_id", trackingId);
      if (data?.length) candidates = data;
    }
    if (!candidates.length) {
      const { data } = await admin
        .from("verified_documents")
        .select("*")
        .or(`file_hash.eq.${fp.file_hash},content_hash.eq.${fp.content_hash},merkle_root.eq.${fp.merkle_root}`)
        .limit(5);
      if (data?.length) candidates = data;
    }
    if (!candidates.length) {
      const { data } = await admin
        .from("verified_documents")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (data?.length) candidates = data;
    }

    const eq = (a?: string, b?: string) => Boolean(a && b && a.trim().toLowerCase() === b.trim().toLowerCase());
    let matched: any = null;
    if (trackingId) {
      matched = candidates.find((c) => eq(c.tracking_id, trackingId)) || null;
    }
    if (!matched) {
      matched = candidates.find(
        (c) => eq(c.file_hash, fp.file_hash) || eq(c.content_hash, fp.content_hash) || eq(c.merkle_root, fp.merkle_root)
      ) || null;
    }

    const computePair = async (reg: any) => {
      const regNorm = reg.normalized_text || "";
      const regTokens = tokenize(regNorm);
      const regWordHashes: string[] = Array.isArray(reg.word_hashes) && reg.word_hashes.length
        ? reg.word_hashes.map((x: any) => String(typeof x === "string" ? x : x?.h || "").toLowerCase()).filter(Boolean)
        : await Promise.all(regTokens.map((t) => sha256HexText(t)));
      const upWordHashes = fp.word_hashes.map((x) => x.h);
      const wh = scoreWordHashes(regWordHashes, upWordHashes);

      const tf1 = tokenF1(fp.tokens, regTokens);
      const ng = jaccard(charNgrams(regNorm, 3), charNgrams(fp.normalized_text, 3));
      const text_score = Number((0.55 * ng + 0.45 * tf1).toFixed(2));

      const regChunkSet = new Set<string>((reg.chunk_hashes || []).map((c: any) => c?.hash).filter(Boolean));
      const upChunkSet = new Set<string>(fp.chunk_hashes.map((c) => c.hash));
      const fixed_chunk_overlap = regChunkSet.size ? jaccard(regChunkSet, upChunkSet) : 0;
      const shingle_jaccard = jaccard(new Set<string>(reg.shingle_hashes || []), new Set<string>(fp.shingle_hashes));
      const chunk_score = Number(Math.max(fixed_chunk_overlap, shingle_jaccard).toFixed(2));

      const crit = compareCriticalFields(reg.critical_fields || extractCriticalFields(regNorm), fp.critical_fields);
      const file_hash_match = eq(fp.file_hash, reg.file_hash);
      const content_hash_match = eq(fp.content_hash, reg.content_hash);
      const merkle_root_match = eq(fp.merkle_root, reg.merkle_root);
      const word_diffs = computeWordDiffs(regTokens, fp.tokens);

      let overall = 0;
      let verdict = "tampered";
      let match_tier = "CONTENT_MISMATCH";
      let explanation = "Low similarity against registered document; content differs.";

      if (reg.status === "revoked") {
        overall = 0;
        verdict = "revoked";
        match_tier = "REVOKED";
        explanation = `Document was revoked (${reg.revoke_reason || "issuer revoked"}).`;
      } else if (file_hash_match && content_hash_match) {
        overall = 100;
        verdict = "authentic";
        match_tier = "EXACT_CRYPTOGRAPHIC_MATCH";
        explanation = "File hash, content hash, word hashes, and Merkle root match 100%.";
      } else if (content_hash_match || merkle_root_match) {
        overall = 99;
        verdict = "authentic";
        match_tier = "SAFE_RE_EXPORT";
        explanation = `Content hash & all ${wh.expected_word_count} word hashes match 100% (raw file bytes differ due to safe re-export/compression).`;
      } else {
        const weighted = regTokens.length < 10
          ? Number((0.60 * text_score + 0.40 * wh.word_hash_match_percent).toFixed(2))
          : Number((0.50 * text_score + 0.30 * wh.word_hash_match_percent + 0.20 * chunk_score).toFixed(2));
        if (crit.mismatch) {
          overall = Math.min(weighted, 55);
          verdict = "tampered";
          match_tier = "CRITICAL_FIELD_MISMATCH";
          explanation = `Critical fields differ (${crit.mismatched.slice(0, 2).join("; ")}). Word-hash match: ${wh.word_hash_match_percent}% (${wh.matched_word_count}/${wh.expected_word_count}).`;
        } else if (weighted >= 88) {
          overall = weighted;
          verdict = "valid";
          match_tier = "HIGH_CONFIDENCE_WORD_HASH_MATCH";
          explanation = `High-confidence match (${overall}%): ${wh.matched_word_count}/${wh.expected_word_count} word hashes match with all critical fields intact.`;
        } else if (weighted >= 65) {
          overall = weighted;
          verdict = "suspicious";
          match_tier = "PARTIAL_MATCH_REVIEW_REQUIRED";
          explanation = `Partial content match (${overall}%): ${wh.matched_word_count}/${wh.expected_word_count} word hashes match. Manual review recommended.`;
        } else {
          overall = weighted;
          verdict = "tampered";
          match_tier = "CONTENT_MISMATCH";
          explanation = `Low similarity (${overall}%): only ${wh.matched_word_count}/${wh.expected_word_count} word hashes match.`;
        }
      }

      return {
        overall,
        verdict,
        match_tier,
        explanation,
        file_hash_match,
        content_hash_match,
        merkle_root_match,
        word_diffs,
        mismatched_fields: crit.mismatched,
        score_breakdown: {
          overall_score: overall,
          text_score,
          chunk_score,
          shingle_jaccard: Number(shingle_jaccard.toFixed(2)),
          fixed_chunk_overlap: Number(fixed_chunk_overlap.toFixed(2)),
          ngram_similarity: Number(ng.toFixed(2)),
          token_f1: Number(tf1.toFixed(2)),
          ...wh,
          file_hash_match,
          content_hash_match,
          merkle_root_match,
          critical_fields_match: !crit.mismatch,
          mismatched_fields: crit.mismatched,
          match_tier,
        },
      };
    };

    let scored: any = null;
    if (matched) {
      scored = await computePair(matched);
    } else {
      let bestText = -1;
      for (const c of candidates) {
        if (!c.normalized_text) continue;
        const sc = await computePair(c);
        if (sc.score_breakdown.text_score > bestText) {
          bestText = sc.score_breakdown.text_score;
          matched = c;
          scored = sc;
        }
      }
      if (bestText < 40) {
        matched = null;
        scored = null;
      }
    }

    const isOnChain = Boolean(
      matched && (matched.anchor_on_blockchain || matched.anchor_status === "anchored" || matched.chain_tx_hash)
    );

    try {
      await admin.from("verification_logs").insert({
        user_id: callerUserId,
        document_name: fileName,
        file_hash: fp.file_hash,
        content_hash: fp.content_hash,
        file_hash_match: scored?.file_hash_match ?? false,
        content_hash_match: scored?.content_hash_match ?? false,
        status: scored?.verdict ?? "tampered",
        matched_document_id: matched?.id ?? null,
        extracted_data: fp.critical_fields.named_fields,
        verification_score: scored?.overall ?? 0,
        score_breakdown: scored?.score_breakdown ?? { match_tier: "NOT_FOUND" },
      });
    } catch {
      // non-fatal log insert
    }

    if (!matched || !scored) {
      return json({
        document_id: null,
        document_type: docType,
        extracted_data: fp.critical_fields.named_fields,
        knowledge_graph: { nodes: [], edges: [] },
        validation: {
          status: "tampered",
          issues: [],
          explanation: "No matching record found in the GrowHaz Database Ledger.",
        },
        file_hash: fp.file_hash,
        content_hash: fp.content_hash,
        tracking_id: trackingId || undefined,
        fileHashMatch: false,
        contentHashMatch: false,
        merkleRootMatch: false,
        verification_score: 0,
        verification_mode: "database_ledger",
        ocr_model: ocrModel,
        match_tier: "NOT_FOUND",
        score_breakdown: {
          overall_score: 0,
          word_hash_match_percent: 0,
          matched_word_count: 0,
          expected_word_count: 0,
          file_hash_match: false,
          content_hash_match: false,
          merkle_root_match: false,
          critical_fields_match: false,
          match_tier: "NOT_FOUND",
        },
        word_diffs: [],
      });
    }

    return json({
      document_id: matched.id,
      document_type: matched.document_type || docType,
      extracted_data: matched.extracted_data || fp.critical_fields.named_fields,
      knowledge_graph: matched.knowledge_graph || { nodes: [], edges: [] },
      validation: {
        status: scored.verdict,
        issues: scored.mismatched_fields,
        explanation: scored.explanation,
      },
      file_hash: fp.file_hash,
      content_hash: fp.content_hash,
      tracking_id: matched.tracking_id,
      matched,
      fileHashMatch: scored.file_hash_match,
      contentHashMatch: scored.content_hash_match,
      merkleRootMatch: scored.merkle_root_match,
      verification_score: scored.overall,
      score_breakdown: scored.score_breakdown,
      word_diffs: scored.word_diffs,
      match_tier: scored.match_tier,
      verification_mode: isOnChain ? "blockchain_and_db" : "database_ledger",
      ocr_model: ocrModel,
      chain_tx_hash: matched.chain_tx_hash || undefined,
      chain_block_number: matched.chain_block_number ?? undefined,
      chain_network: matched.chain_network || undefined,
      chain_explorer_url: matched.chain_explorer_url || undefined,
      merkle: {
        cleanedText: fp.normalized_text,
        tokens: fp.tokens.slice(0, 100),
        chunks: [],
        chunkHashes: fp.chunk_hashes,
        merkleRoot: fp.merkle_root,
        totalTokens: fp.total_tokens,
        totalChunks: fp.total_chunks,
        tree: [],
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Unknown error";
    console.error("db-doc-verify error:", msg);
    return json({ error: msg }, 500);
  }
});
