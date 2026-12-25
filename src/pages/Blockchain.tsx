import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Seo } from "@/components/Seo";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  Brain,
  Database,
  Network,
  FileCheck2,
  Upload,
  Loader2,
  FileText,
  Hash,
  Search,
  Sparkles,
  Link2,
  Wallet,
  Building2,
  Coins,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  DOCUMENT_REGISTRY_ADDRESS,
  USER_REGISTRY_ADDRESS,
} from "@/lib/contractConfig";
import { useBlockchainLookup } from "@/hooks/useBlockchainLookup";
import type { VerifyResult } from "@/types/blockchain";
import { VerificationReport } from "@/components/blockchain/VerificationReport";
import { ForensicLayer } from "@/components/blockchain/ForensicLayer";
import { OnChainRegistryHub } from "@/components/chain/OnChainRegistryHub";
import { extractAndHash } from "@/lib/documentExtractor";


const ARBITRUM_EXPLORER = "https://arbiscan.io";

type Mode = "issue" | "verify" | "bulk" | "lookup";

const features = [
  { icon: ShieldCheck, label: "Blockchain Trust" },
  { icon: Brain, label: "AI Knowledge Graph" },
  { icon: Database, label: "Decentralized Storage" },
  { icon: FileCheck2, label: "Explainable Verification" },
];

const flow = [
  { icon: Upload, label: "Upload Document" },
  { icon: Brain, label: "AI Extraction" },
  { icon: Network, label: "Knowledge Graph" },
  { icon: Hash, label: "Dual Hash" },
  { icon: Database, label: "Store on Chain" },
  { icon: Search, label: "Verify Anywhere" },
];

async function fileToBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const s = r.result as string;
      res(s.split(",")[1]);
    };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

async function fileSha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export default function Blockchain() {
  const [mode, setMode] = useState<Mode>("issue");
  const [file, setFile] = useState<File | null>(null);
  const [bulkFiles, setBulkFiles] = useState<File[]>([]);
  const [bulkProgress, setBulkProgress] = useState<{ done: number; total: number; current: string }>({ done: 0, total: 0, current: "" });
  const [bulkResults, setBulkResults] = useState<{ name: string; status: "ok" | "error"; message?: string; id?: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [jobStage, setJobStage] = useState<string>("");
  const [trackingIdInput, setTrackingIdInput] = useState<string>("");
  const [anchorOnBlockchain, setAnchorOnBlockchain] = useState<boolean>(false);
  const [anchorProcessOnBlockchain, setAnchorProcessOnBlockchain] = useState<boolean>(false);
  const [ocrEndpointUrl, setOcrEndpointUrl] = useState<string>(() => {
    try {
      return localStorage.getItem("growhaz_self_hosted_ocr_url") || "";
    } catch {
      return "";
    }
  });
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const unmountedRef = useRef(false);
  const [genesisHash, setGenesisHash] = useState<string | null>(null);
  const [lookupQuery, setLookupQuery] = useState("");
  const { lookup, loading: lookupLoading, result: lookupResult, clear: clearLookup } = useBlockchainLookup();

  useEffect(() => {
    unmountedRef.current = false;
    supabase.auth.getSession().then(({ data }) => setUserId(data.session?.user?.id ?? null));
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    supabase.from("blockchain_ledger").select("hash").eq("block_index", 0).limit(1).single()
      .then(({ data }) => { if (data?.hash) setGenesisHash(data.hash); });
  }, []);

  const pollDocumentJob = async (jobId: string): Promise<VerifyResult> => {
    const maxAttempts = 60; // 60 * 3s = 3 minutes
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      if (unmountedRef.current) throw new Error("Cancelled");
      await new Promise((res) => setTimeout(res, 3000));
      const { data: jobRow, error: jobErr } = await supabase
        .from("document_jobs" as any)
        .select("*")
        .eq("id", jobId)
        .maybeSingle();

      if (jobErr) throw new Error(jobErr.message);
      if (!jobRow) continue;

      const status = (jobRow as any).status;
      if (status === "queued") {
        setJobStage("Queued on GitHub Actions worker...");
      } else if (status === "processing") {
        setJobStage("Extracting text, scoring & checking Arbitrum One...");
      } else if (status === "complete") {
        return (jobRow as any).result as VerifyResult;
      } else if (status === "failed") {
        throw new Error((jobRow as any).error_message || "Server-side document processing failed");
      }
    }
    throw new Error("Server job timed out after 3 minutes. Check your profile or try again.");
  };

  const handleOcrUrlChange = (value: string) => {
    setOcrEndpointUrl(value);
    try {
      localStorage.setItem("growhaz_self_hosted_ocr_url", value.trim());
    } catch {
      // ignore storage errors
    }
  };

  const handleProcess = async () => {
    if (!file) return toast.error("Please select a document");
    if (!userId) return toast.error("Please sign in first");

    setLoading(true);
    setResult(null);
    const useOnChainWorker = mode === "issue" && anchorOnBlockchain;
    setJobStage(
      useOnChainWorker
        ? "Uploading document for optional Arbitrum One anchoring..."
        : "Extracting text & computing word hashes..."
    );
    try {
      let serverResult: VerifyResult;

      if (!useOnChainWorker) {
        // Fast Database-First flow (works 100% without blockchain!)
        const fileHashHex = await fileSha256(file);
        const trimmedOcr = ocrEndpointUrl.trim();
        let extractedText = "";
        let ocrModel = "browser-extractor";

        if (trimmedOcr && file.type.startsWith("image/")) {
          setJobStage("Extracting content with your self-hosted OCR model...");
          const ocrFd = new FormData();
          ocrFd.append("file", file);
          const ocrResp = await fetch(trimmedOcr, { method: "POST", body: ocrFd });
          if (ocrResp.ok) {
            const ctype = ocrResp.headers.get("content-type") || "";
            if (ctype.includes("application/json")) {
              const ocrJson = await ocrResp.json();
              extractedText = String(
                ocrJson?.text || ocrJson?.markdown || ocrJson?.content || ocrJson?.result || ""
              ).trim();
            } else {
              extractedText = (await ocrResp.text()).trim();
            }
            if (extractedText) ocrModel = "self-hosted-ocr";
          }
        }

        if (!extractedText) {
          setJobStage("Extracting text locally for word-hash matching...");
          const parsed = await extractAndHash(file);
          extractedText = (parsed?.rawText || "").trim();
          ocrModel = "browser-tesseract";
        }

        if (!extractedText || extractedText.length < 2) {
          throw new Error("Could not extract readable text from this file.");
        }

        setJobStage(
          mode === "verify"
            ? "Matching file hash, content hash & word hashes against database..."
            : "Saving word hashes & Merkle root to GrowHaz Database Ledger..."
        );

        const { data: dbData, error: dbErr } = await supabase.functions.invoke("db-doc-verify", {
          body: {
            mode: mode === "verify" ? "verify" : "issue",
            fileName: file.name,
            fileHash: fileHashHex,
            extractedText,
            trackingId: mode === "verify" ? trackingIdInput.trim() : "",
            ocrModel,
            anchorOnBlockchain,
            anchorProcessOnBlockchain,
          },
        });
        if (dbErr) throw new Error(dbErr.message);
        if (dbData?.error) throw new Error(dbData.error);
        serverResult = dbData as VerifyResult;
      } else {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("mode", "issue");
        fd.append("anchorOnBlockchain", "true");
        fd.append("anchorProcessOnBlockchain", anchorProcessOnBlockchain ? "true" : "false");

        const { data: submitData, error: submitErr } = await supabase.functions.invoke("submit-document-job", {
          body: fd,
        });
        if (submitErr) throw new Error(submitErr.message);
        if (submitData?.error) throw new Error(submitData.error);
        if (!submitData?.job_id) throw new Error("Server did not return a job ID");

        setJobStage("Dispatched to Arbitrum One anchoring worker...");
        serverResult = await pollDocumentJob(submitData.job_id);
      }

      if (mode === "verify" && file.type.startsWith("image/")) {
        serverResult.uploadedPreview = URL.createObjectURL(file);
      }
      if (mode === "verify" && serverResult.matched?.storage_path) {
        const { data: signed } = await supabase.storage
          .from("verified-documents")
          .createSignedUrl(serverResult.matched.storage_path, 300);
        if (signed?.signedUrl) serverResult.originalPreview = signed.signedUrl;
      }

      setResult(serverResult);
      if (mode === "issue") {
        toast.success(
          useOnChainWorker
            ? "Document issued & anchored on Arbitrum One ✓"
            : "Document saved to GrowHaz Database Ledger with word hashes ✓"
        );
      } else {
        toast.success(`Verification complete (Score: ${serverResult.verification_score ?? 0}%)`);
      }
    } catch (e: any) {
      console.error(e);
      if (e.message !== "Cancelled") {
        toast.error(e.message || "Server processing failed");
      }
    } finally {
      setLoading(false);
      setJobStage("");
    }
  };

  const handleBulkProcess = async () => {
    if (!userId) return toast.error("Please sign in first");
    if (bulkFiles.length === 0) return toast.error("Please select documents");

    setLoading(true);
    setBulkResults([]);
    setBulkProgress({ done: 0, total: bulkFiles.length, current: "" });

    const results: typeof bulkResults = [];
    for (let i = 0; i < bulkFiles.length; i++) {
      const f = bulkFiles[i];
      setBulkProgress({ done: i, total: bulkFiles.length, current: f.name });
      try {
        const fd = new FormData();
        fd.append("file", f);
        fd.append("mode", "issue");
        const { data: submitData, error: submitErr } = await supabase.functions.invoke("submit-document-job", {
          body: fd,
        });
        if (submitErr) throw new Error(submitErr.message);
        if (submitData?.error) throw new Error(submitData.error);
        const serverResult = await pollDocumentJob(submitData.job_id);
        results.push({
          name: f.name,
          status: "ok",
          id: serverResult.document_id || serverResult.tracking_id || undefined,
        });
      } catch (e: any) {
        console.error(e);
        results.push({ name: f.name, status: "error", message: e.message || "Failed" });
      }
      setBulkResults([...results]);
    }
    setBulkProgress({ done: bulkFiles.length, total: bulkFiles.length, current: "" });
    setLoading(false);
    toast.success(`Bulk complete: ${results.filter(r => r.status === "ok").length}/${bulkFiles.length} issued`);
  };

  return (
    <Layout>
      <Seo
        title={"Blockchain Document Verification — GrowHaz"}
        description={"Verify document authenticity with GrowHaz: file hash, content hash and Merkle evidence root anchored on-chain, plus a tamper-proof timeline of every process step and approver."}
        path="/blockchain"
      />
      {/* Hero */}
      <section className="section-container py-6 sm:py-10 lg:py-16">
        <div className="flex flex-col max-w-2xl lg:max-w-[48%] mx-auto lg:mx-0 text-center lg:text-left">
          <div className="order-1">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-primary/10 border border-primary/20 mb-3 lg:mb-6">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-xs sm:text-sm font-medium text-primary">AI + Blockchain</span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-3 lg:mb-6">
              Intelligent <span className="gradient-text">Document Verification</span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0 mb-3 lg:mb-8 px-2 lg:px-0">
              Decentralized authentication that combines blockchain trust, AI reasoning, and a knowledge
              graph to verify the meaning — not just the bytes — of any credential.
            </p>
          </div>

          {/* Shared Mobile Visual Slot — real 3D Isometric Blockchain resizes here on <1024px */}
          <div
            data-mobile-hero-slot
            className="order-2 lg:hidden h-[235px] sm:h-[280px] w-full pointer-events-none"
            aria-hidden="true"
          />

          <div className="order-3 lg:order-2 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 lg:gap-4 mt-2 lg:mt-0 mb-4 lg:mb-8">
            {features.map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center gap-1.5 lg:gap-2 p-2.5 sm:p-3 lg:p-4 rounded-xl bg-white/95 border border-border"
              >
                <item.icon className="w-5 h-5 lg:w-6 lg:h-6 text-primary" />
                <span className="text-xs sm:text-sm font-medium text-center leading-tight">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Genesis Block & Network Stats */}
      <section className="section-container pt-0">
        <div className="max-w-3xl mx-auto">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-primary/5 via-card to-accent/5 border border-primary/20 mb-8">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <Database className="w-5 h-5 text-primary" />
              Genesis Block & Network Stats
            </h2>
            <div className="grid gap-3 md:grid-cols-4">
              <div className="p-3 rounded-xl bg-white/95 border border-border">
                <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Network</span>
                <p className="font-medium text-sm">Arbitrum One (Gasless Relayer)</p>
              </div>
              <div className="p-3 rounded-xl bg-white/95 border border-border">
                <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Wallet Required</span>
                <p className="font-medium text-sm">None (Coin Billing)</p>
              </div>
              <div className="p-3 rounded-xl bg-white/95 border border-border col-span-2">
                <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Organization &amp; Trust Relayer</span>
                <a href={`${ARBITRUM_EXPLORER}/address/${USER_REGISTRY_ADDRESS}`} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-primary hover:underline break-all block">{USER_REGISTRY_ADDRESS}</a>
              </div>
            </div>
            {genesisHash && (
              <div className="mt-3 p-3 rounded-xl bg-white/95 border border-border">
                <span className="text-[10px] uppercase tracking-wider text-emerald-700 font-semibold">Genesis Block Hash</span>
                <code className="font-mono text-xs break-all block mt-1">{genesisHash}</code>
              </div>
            )}
            <div className="mt-3 p-3 rounded-xl bg-white/95 border border-border">
              <span className="text-[10px] uppercase tracking-wider text-primary font-semibold">Document Registry Contract</span>
              <a href={`${ARBITRUM_EXPLORER}/address/${DOCUMENT_REGISTRY_ADDRESS}`} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-primary hover:underline break-all block">{DOCUMENT_REGISTRY_ADDRESS}</a>
            </div>
            <div className="mt-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                Gasless Server-Side Anchoring on Arbitrum One — Pay with Platform Coins, No Wallet or Gas Needed.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Verify / Issue Tool */}
      <section className="section-container pt-0">
        <Card className="max-w-3xl mx-auto p-4 sm:p-6 md:p-8">
          <div className="grid grid-cols-4 gap-2 sm:gap-3 mb-6">
            <button
              onClick={() => { setMode("issue"); setResult(null); clearLookup(); }}
              className={`flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl border transition ${mode === "issue" ? "bg-primary/10 border-primary text-primary" : "bg-white/95 border-border hover:border-primary/40"
                }`}
            >
              <FileText className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="text-xs sm:text-sm font-medium">Issue</span>
            </button>
            <button
              onClick={() => { setMode("bulk"); setResult(null); clearLookup(); }}
              className={`flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl border transition ${mode === "bulk" ? "bg-primary/10 border-primary text-primary" : "bg-white/95 border-border hover:border-primary/40"
                }`}
            >
              <Upload className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="text-xs sm:text-sm font-medium">Bulk</span>
            </button>
            <button
              onClick={() => { setMode("verify"); setResult(null); clearLookup(); }}
              className={`flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl border transition ${mode === "verify" ? "bg-primary/10 border-primary text-primary" : "bg-white/95 border-border hover:border-primary/40"
                }`}
            >
              <Search className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="text-xs sm:text-sm font-medium">Verify</span>
            </button>
            <button
              onClick={() => { setMode("lookup"); setResult(null); }}
              className={`flex flex-col items-center gap-1.5 sm:gap-2 p-3 sm:p-4 rounded-xl border transition ${mode === "lookup" ? "bg-primary/10 border-primary text-primary" : "bg-white/95 border-border hover:border-primary/40"
                }`}
            >
              <Link2 className="w-5 h-5 sm:w-6 sm:h-6" />
              <span className="text-xs sm:text-sm font-medium">Lookup</span>
            </button>
          </div>

          {mode === "lookup" ? (
            <div className="space-y-4">
              <p className="text-xs text-muted-foreground text-center">
                Enter a <strong>transaction hash</strong>, <strong>wallet address</strong>, or <strong>file/document hash</strong> to extract data from the smart contract and IPFS.
              </p>
              <div className="flex gap-2">
                <Input
                  id="blockchain-lookup-input"
                  value={lookupQuery}
                  onChange={e => setLookupQuery(e.target.value)}
                  placeholder="0x tx hash / 0x wallet / 64-char file hash / doc ID"
                  className="font-mono text-xs"
                  onKeyDown={e => { if (e.key === "Enter" && lookupQuery.trim()) lookup(lookupQuery); }}
                />
                <Button
                  onClick={() => lookup(lookupQuery)}
                  disabled={lookupLoading || !lookupQuery.trim()}
                  variant="hero"
                  size="sm"
                  className="shrink-0"
                >
                  {lookupLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>

              {lookupLoading && (
                <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                  <Loader2 className="w-5 h-5 animate-spin text-primary" />
                  <span className="text-sm">Querying index → smart contract → IPFS...</span>
                </div>
              )}

              {lookupResult && !lookupLoading && (
                <div className="space-y-4 mt-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">{lookupResult.inputType.replace("_", " ")}</Badge>
                    <span className="text-xs text-muted-foreground">detected input type</span>
                  </div>

                  {lookupResult.error && (
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">{lookupResult.error}</div>
                  )}

                  {lookupResult.contractUserData?.exists && (
                    <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <Wallet className="w-4 h-4 text-primary" />
                        On-Chain User Profile
                        <Badge className="ml-auto" variant="secondary">Live from Contract</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-muted-foreground">Name</span><p className="font-medium">{lookupResult.contractUserData.name || "—"}</p></div>
                        <div><span className="text-muted-foreground">Profession</span><p className="font-medium">{lookupResult.contractUserData.profession || "—"}</p></div>
                        <div><span className="text-muted-foreground">Wallet</span><code className="text-[10px] break-all">{lookupResult.contractUserData.walletAddress}</code></div>
                        <div><span className="text-muted-foreground">Registered</span><p className="font-medium">{lookupResult.contractUserData.registeredAt ? new Date(lookupResult.contractUserData.registeredAt * 1000).toLocaleDateString() : "—"}</p></div>
                        <div className="col-span-2"><span className="text-muted-foreground">IPFS CID</span><code className="text-[10px] break-all block">{lookupResult.contractUserData.ipfsCid || "—"}</code></div>
                      </div>
                    </div>
                  )}

                  {lookupResult.ipfsProfileData && (
                    <div className="p-4 rounded-xl border border-border bg-white/95 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <Database className="w-4 h-4 text-primary" />
                        IPFS Profile Data
                        <Badge className="ml-auto" variant="secondary">Decentralized Storage</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(lookupResult.ipfsProfileData).slice(0, 10).map(([k, v]) => (
                          <div key={k}>
                            <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                            <p className="font-medium break-words">{String(v)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {lookupResult.contractDocData && lookupResult.contractDocData.issuer !== "0x0000000000000000000000000000000000000000" && (
                    <div className="p-4 rounded-xl border border-primary/30 bg-primary/5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <FileCheck2 className="w-4 h-4 text-primary" />
                        On-Chain Document
                        <Badge className="ml-auto" variant="secondary">Live from Contract</Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-muted-foreground">Doc ID</span><p className="font-medium break-all">{lookupResult.contractDocData.docId}</p></div>
                        <div><span className="text-muted-foreground">Type</span><p className="font-medium">{lookupResult.contractDocData.docType || "—"}</p></div>
                        <div><span className="text-muted-foreground">Issuer</span><code className="text-[10px] break-all">{lookupResult.contractDocData.issuer}</code></div>
                        <div><span className="text-muted-foreground">Registered</span><p className="font-medium">{lookupResult.contractDocData.timestamp ? new Date(lookupResult.contractDocData.timestamp * 1000).toLocaleDateString() : "—"}</p></div>
                        <div className="col-span-2"><span className="text-muted-foreground">File Hash</span><code className="text-[10px] break-all block">{lookupResult.contractDocData.fileHash}</code></div>
                        <div className="col-span-2"><span className="text-muted-foreground">Merkle Root</span><code className="text-[10px] break-all block">{lookupResult.contractDocData.merkleRoot}</code></div>
                        <div className="col-span-2"><span className="text-muted-foreground">IPFS CID</span><code className="text-[10px] break-all block">{lookupResult.contractDocData.contentIpfsCid}</code></div>
                      </div>
                    </div>
                  )}

                  {lookupResult.ipfsDocumentData && (
                    <div className="p-4 rounded-xl border border-border bg-white/95 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <Database className="w-4 h-4 text-primary" />
                        IPFS Document Data
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(lookupResult.ipfsDocumentData).slice(0, 12).map(([k, v]) => (
                          <div key={k}>
                            <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                            <p className="font-medium break-words">{String(v)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {lookupResult.userRegistrations.length > 0 && (
                    <div className="p-4 rounded-xl border border-border bg-white/95 space-y-2">
                      <div className="text-sm font-semibold flex items-center gap-2"><Hash className="w-4 h-4 text-primary" />Index: User Registrations ({lookupResult.userRegistrations.length})</div>
                      {lookupResult.userRegistrations.map((r: any, i: number) => (
                        <div key={i} className="text-xs space-y-1 p-2 rounded-lg bg-background/50 border border-border">
                          <div><span className="text-muted-foreground">Wallet:</span> <code className="break-all">{r.wallet_address}</code></div>
                          <div><span className="text-muted-foreground">Tx:</span> <a href={`${ARBITRUM_EXPLORER}/tx/${r.transaction_hash}`} target="_blank" className="text-primary hover:underline">{r.transaction_hash?.slice(0, 10)}...</a></div>
                        </div>
                      ))}
                    </div>
                  )}

                  {lookupResult.documentRegistrations.length > 0 && (
                    <div className="p-4 rounded-xl border border-border bg-white/95 space-y-2">
                      <div className="text-sm font-semibold flex items-center gap-2"><FileText className="w-4 h-4 text-primary" />Index: Documents ({lookupResult.documentRegistrations.length})</div>
                      {lookupResult.documentRegistrations.map((d: any, i: number) => (
                        <div key={i} className="text-xs space-y-1 p-2 rounded-lg bg-background/50 border border-border">
                          <div><span className="text-muted-foreground">Name:</span> {d.document_name}</div>
                          <div><span className="text-muted-foreground">Type:</span> {d.document_type}</div>
                          <div><span className="text-muted-foreground">Tx:</span> <a href={`${ARBITRUM_EXPLORER}/tx/${d.transaction_hash}`} target="_blank" className="text-primary hover:underline">{d.transaction_hash?.slice(0, 10)}...</a></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div
                className={`border-2 border-dashed rounded-xl p-8 text-center transition cursor-pointer ${file ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                onClick={() => mode === "bulk" ? bulkInputRef.current?.click() : fileInputRef.current?.click()}
              >
                <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium">
                  {mode === "bulk"
                    ? bulkFiles.length > 0
                      ? `${bulkFiles.length} documents selected`
                      : "Click to select multiple documents"
                    : file
                      ? file.name
                      : "Click to upload document"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {mode === "bulk" ? "PDF, DOCX, CSV, TXT, PNG, JPG" : "PDF, DOCX, CSV, TXT, PNG, JPG"}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.tiff"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <input
                  ref={bulkInputRef}
                  type="file"
                  accept=".pdf,.docx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.tiff"
                  multiple
                  className="hidden"
                  onChange={(e) => setBulkFiles(Array.from(e.target.files || []))}
                />
              </div>

              {mode === "verify" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground" htmlFor="verify-tracking-id">
                    Tracking / Certificate ID (optional — improves matching across re-formatted scans)
                  </label>
                  <Input
                    id="verify-tracking-id"
                    value={trackingIdInput}
                    onChange={(e) => setTrackingIdInput(e.target.value)}
                    placeholder="e.g. DOC-A1B2C3D4"
                    className="font-mono text-xs"
                  />
                </div>
              )}

              {loading && jobStage && (
                <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                  <span>{jobStage}</span>
                </div>
              )}

              {mode === "bulk" && bulkFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium">Selected files:</div>
                  <div className="max-h-40 overflow-y-auto space-y-1">
                    {bulkFiles.map((f, i) => (
                      <div key={i} className="text-xs p-2 rounded bg-white/95 border border-border">{f.name}</div>
                    ))}
                  </div>
                </div>
              )}

              {mode === "bulk" && bulkResults.length > 0 && (
                <div className="space-y-2">
                  <div className="text-sm font-medium">Bulk results:</div>
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {bulkResults.map((r, i) => (
                      <div key={i} className={`text-xs p-2 rounded border ${r.status === "ok" ? "bg-emerald-500/10 border-emerald-500/30" : "bg-destructive/10 border-destructive/30"}`}>
                        <span className="font-medium">{r.name}</span> – {r.status === "ok" ? "✓ Issued" : `✗ ${r.message}`}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {bulkProgress.total > 0 && bulkProgress.done < bulkProgress.total && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span>Processing: {bulkProgress.current}</span>
                    <span>{bulkProgress.done} / {bulkProgress.total}</span>
                  </div>
                  <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div className="h-full bg-primary transition-all" style={{ width: `${(bulkProgress.done / bulkProgress.total) * 100}%` }} />
                  </div>
                </div>
              )}

              {mode === "issue" && (
                <div className="p-3.5 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 space-y-2.5 text-left">
                  <div className="text-xs font-semibold text-[#134371]">
                    Storage &amp; Verification Options (Database-First)
                  </div>
                  <label className="flex items-start gap-2.5 cursor-pointer text-xs text-[#2B4563]">
                    <input
                      type="checkbox"
                      checked={anchorOnBlockchain}
                      onChange={(e) => {
                        setAnchorOnBlockchain(e.target.checked);
                        if (!e.target.checked) setAnchorProcessOnBlockchain(false);
                      }}
                      className="mt-0.5 rounded border-border accent-[#DB0D75]"
                    />
                    <span>
                      <strong>Anchor file &amp; content hash on Blockchain (Arbitrum One — Optional)</strong>
                      <span className="block text-[11px] text-[#546E8A]">
                        Leave unchecked to store instantly in the GrowHaz Database Ledger with full word-hash matching.
                      </span>
                    </span>
                  </label>
                  <label
                    className={`flex items-start gap-2.5 text-xs ${
                      anchorOnBlockchain ? "cursor-pointer text-[#2B4563]" : "opacity-50 cursor-not-allowed text-[#546E8A]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={!anchorOnBlockchain}
                      checked={anchorProcessOnBlockchain}
                      onChange={(e) => setAnchorProcessOnBlockchain(e.target.checked)}
                      className="mt-0.5 rounded border-border accent-[#DB0D75]"
                    />
                    <span>
                      <strong>Track process lifecycle steps on Blockchain (Optional)</strong>
                    </span>
                  </label>
                </div>
              )}

              <div className="space-y-1.5 text-left">
                <label className="text-xs font-medium text-muted-foreground" htmlFor="self-hosted-ocr-url">
                  Self-Hosted OCR Endpoint URL (optional — leaves browser extractor as fallback)
                </label>
                <Input
                  id="self-hosted-ocr-url"
                  value={ocrEndpointUrl}
                  onChange={(e) => handleOcrUrlChange(e.target.value)}
                  placeholder="http://localhost:8000/ocr or https://your-ocr-server/ocr"
                  className="font-mono text-xs"
                />
              </div>

              {((mode === "issue" && file && anchorOnBlockchain) || (mode === "bulk" && bulkFiles.length > 0)) && (
                <div className="p-3 rounded-xl bg-primary/10 border border-primary/30 text-xs flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-medium">
                    <Coins className="w-4 h-4 text-primary shrink-0" />
                    Optional Blockchain Anchoring Fee: <strong>₹99 (99 Coins) per document</strong>
                  </span>
                  <Link to="/wallet" className="text-primary hover:underline shrink-0">
                    Add Coins
                  </Link>
                </div>
              )}

              <Button
                onClick={mode === "bulk" ? handleBulkProcess : handleProcess}
                disabled={loading || (mode === "bulk" ? bulkFiles.length === 0 : !file)}
                variant="hero"
                className="w-full"
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {mode === "bulk"
                  ? bulkFiles.length > 0
                    ? `Bulk Issue Documents — ₹${bulkFiles.length * 99}`
                    : "Bulk Issue Documents"
                  : mode === "verify"
                  ? "Verify Document (Database + Word Hashes)"
                  : file
                  ? anchorOnBlockchain
                    ? "Issue & Anchor on Blockchain — ₹99"
                    : "Issue to Database Ledger (Instant)"
                  : "Issue Document"}
              </Button>
            </div>
          )}
        </Card>
      </section>
      {/* Verification Report Component */}
      {result && <VerificationReport result={result} />}

      {/* Forensic + Hash verification layer (verify mode only) */}
      {mode === "verify" && file && (
        <ForensicLayer
          file={file}
          userId={userId}
          fileHash={result?.file_hash}
          contentHash={result?.content_hash}
          merkleRoot={result?.merkle?.merkleRoot}
          leafHashes={result?.merkle?.chunkHashes}
          fileHashMatch={result?.fileHashMatch}
          contentHashMatch={result?.contentHashMatch}
          merkleRootMatch={result?.merkleRootMatch}
        />
      )}

      {/* How it works */}
      <section className="section-container bg-white/95">
        <div className="text-center mb-12">
          <h2 className="section-title mb-4">
            How It <span className="gradient-text">Works</span>
          </h2>
          <p className="section-subtitle mx-auto">
            Verification = Integrity + Meaning + Logical Validation
          </p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {flow.map((s, i) => (
            <div
              key={i}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border"
            >
              <s.icon className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-center">{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Innovations */}
      <section className="section-container">
        <div className="text-center mb-12">
          <h2 className="section-title mb-4">
            Core <span className="gradient-text">Innovations</span>
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: Hash, label: "Dual Hash Verification" },
            { icon: Network, label: "Knowledge Graph Logic" },
            { icon: Brain, label: "Explainable AI" },
            { icon: Database, label: "Hybrid Architecture" },
          ].map((item, i) => (
            <div
              key={i}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border"
            >
              <item.icon className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium text-center">{item.label}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="section-container space-y-8">
        <Card className="p-6 border-primary/30 bg-white/95 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Want a Blockchain Verification Layer in Your System?
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Companies, colleges &amp; institutes can integrate our Arbitrum One + ArDrive API key to issue 100–2,000 certificates with QR codes and full process tracking.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button asChild variant="outline">
              <Link to="/blockchain-enterprise">Explore Enterprise Layer</Link>
            </Button>
            <Button asChild variant="hero">
              <Link to="/contact">Contact Us</Link>
            </Button>
          </div>
        </Card>
        <OnChainRegistryHub defaultTab="search" />
      </section>
    </Layout>
  );
}

