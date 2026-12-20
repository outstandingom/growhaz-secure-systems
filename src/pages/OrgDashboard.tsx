import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import {
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  ExternalLink,
  FileBadge2,
  FileCheck2,
  KeyRound,
  Loader2,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Upload,
} from "lucide-react";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/Seo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useOrgAccess, type VerifiedOrganization } from "@/hooks/useOrgAccess";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface DashboardStats {
  totalRegistered: number;
  totalActive: number;
  totalRevoked: number;
  totalVerified: number;
  totalApiJobs: number;
  totalCoinsSpent: number;
}

export default function OrgDashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedOrgId = searchParams.get("orgId") || "";

  const { hasOrgAccess, verifiedOrg, isAdmin, loading: accessLoading } = useOrgAccess();

  const [org, setOrg] = useState<VerifiedOrganization | null>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [documents, setDocuments] = useState<any[]>([]);
  const [verificationLogs, setVerificationLogs] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalRegistered: 0,
    totalActive: 0,
    totalRevoked: 0,
    totalVerified: 0,
    totalApiJobs: 0,
    totalCoinsSpent: 0,
  });
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string>("");

  // File upload issue state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [issuingFile, setIssuingFile] = useState(false);
  const [uploadStage, setUploadStage] = useState("");
  const [fileIssueResult, setFileIssueResult] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const unmountedRef = useRef(false);

  // Quick structured certificate issue state
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState("Certificate");
  const [recipientName, setRecipientName] = useState("");
  const [certCode, setCertCode] = useState("");
  const [verifiedBy, setVerifiedBy] = useState("");
  const [completedBy, setCompletedBy] = useState("");
  const [storageTier, setStorageTier] = useState<"hash_only" | "onchain_storage">("hash_only");
  const [issuingCert, setIssuingCert] = useState(false);
  const [issuedCertResult, setIssuedCertResult] = useState<any>(null);

  // Bulk issuance state (up to 2,000 certs via CSV)
  const [bulkCsvText, setBulkCsvText] = useState(
    "document_name,recipient_name,certificate_code,issued_by,completed_by\nFull Stack Certificate,Om Uikey,GHZ-DEMO-001,Exam Controller,Registrar"
  );
  const [bulkTier, setBulkTier] = useState<"hash_only" | "onchain_storage">("hash_only");
  const [issuingBulk, setIssuingBulk] = useState(false);
  const [bulkOutput, setBulkOutput] = useState<any>(null);

  // Process lifecycle step state (issued, approved, completed, bought, delivered)
  const [stepTrackingId, setStepTrackingId] = useState("");
  const [stepStage, setStepStage] = useState("Approved");
  const [stepActorName, setStepActorName] = useState("");
  const [stepActorRole, setStepActorRole] = useState("Approver");
  const [stepNotes, setStepNotes] = useState("");
  const [addingStep, setAddingStep] = useState(false);
  const [stepResult, setStepResult] = useState<any>(null);

  // Registered documents search & revocation
  const [docSearch, setDocSearch] = useState("");
  const [revokeTarget, setRevokeTarget] = useState<any>(null);
  const [revokeReason, setRevokeReason] = useState("Revoked by issuing organization");
  const [revoking, setRevoking] = useState(false);

  // API key rotation
  const [rotatingKey, setRotatingKey] = useState(false);
  const [rotatedKey, setRotatedKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);

  useEffect(() => {
    unmountedRef.current = false;
    return () => {
      unmountedRef.current = true;
    };
  }, []);

  useEffect(() => {
    if (!accessLoading && !hasOrgAccess) {
      navigate("/");
    }
  }, [accessLoading, hasOrgAccess, navigate]);

  const loadDashboard = useCallback(async () => {
    if (!hasOrgAccess) return;
    setLoadingStats(true);
    setStatsError("");
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "org_dashboard_stats",
          orgId: requestedOrgId || undefined,
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to load organization dashboard");
      }
      setOrg(data.organization);
      setCoinBalance(Number(data.coinBalance || 0));
      setDocuments(data.documents || []);
      setVerificationLogs(data.verificationLogs || []);
      setJobs(data.jobs || []);
      setStats(
        data.stats || {
          totalRegistered: 0,
          totalActive: 0,
          totalRevoked: 0,
          totalVerified: 0,
          totalApiJobs: 0,
          totalCoinsSpent: 0,
        }
      );
    } catch (err: any) {
      setStatsError(err?.message || "Could not load organization data");
    } finally {
      setLoadingStats(false);
    }
  }, [hasOrgAccess, requestedOrgId]);

  useEffect(() => {
    if (!accessLoading && hasOrgAccess) {
      loadDashboard();
    }
  }, [accessLoading, hasOrgAccess, loadDashboard]);

  const pollJob = async (jobId: string) => {
    for (let i = 0; i < 60; i++) {
      if (unmountedRef.current) throw new Error("Cancelled");
      await new Promise((r) => setTimeout(r, 3000));
      const { data: row, error } = await supabase
        .from("document_jobs" as any)
        .select("*")
        .eq("id", jobId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!row) continue;
      const status = (row as any).status;
      if (status === "queued") setUploadStage("Queued on GitHub Actions server...");
      if (status === "processing") setUploadStage("Extracting, Merkle hashing & anchoring on Arbitrum One...");
      if (status === "complete") return (row as any).result;
      if (status === "failed") throw new Error((row as any).error_message || "Server job failed");
    }
    throw new Error("Timed out waiting for server worker");
  };

  const handleFileIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile || !org) return toast.error("Select a document first");
    setIssuingFile(true);
    setFileIssueResult(null);
    setUploadStage("Uploading document to server...");
    try {
      const fd = new FormData();
      fd.append("file", uploadFile);
      fd.append("mode", "issue");
      fd.append("orgId", org.id);

      const { data, error } = await supabase.functions.invoke("submit-document-job", { body: fd });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      if (!data?.job_id) throw new Error("Server did not return a job ID");

      setUploadStage("Dispatched to server pipeline...");
      const res = await pollJob(data.job_id);
      setFileIssueResult(res);
      toast.success("Document issued & anchored on Arbitrum One!");
      await loadDashboard();
    } catch (err: any) {
      if (err?.message !== "Cancelled") {
        toast.error(err?.message || "Failed to issue document");
      }
    } finally {
      setIssuingFile(false);
      setUploadStage("");
    }
  };

  const handleStructuredIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim() || !org) return toast.error("Certificate title is required");
    setIssuingCert(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "issue_certificate",
          orgId: org.id,
          documentName: docName.trim(),
          documentType: docType,
          recipientName: recipientName.trim(),
          certificateCode: certCode.trim(),
          verifiedBy: verifiedBy.trim() || org.org_name,
          completedBy: completedBy.trim() || verifiedBy.trim() || org.org_name,
          storageTier,
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to issue certificate");
      }
      setIssuedCertResult(data);
      toast.success("Certificate anchored & QR code generated!");
      setDocName("");
      setRecipientName("");
      setCertCode("");
      setCompletedBy("");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Certificate issuance failed");
    } finally {
      setIssuingCert(false);
    }
  };

  const handleBulkCsvIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org) return;
    const lines = bulkCsvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return toast.error("Add a header row and at least 1 certificate row");
    const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
    const items = lines.slice(1).map((line) => {
      const cells = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const get = (key: string) => {
        const idx = headers.indexOf(key);
        return idx >= 0 ? cells[idx] || "" : "";
      };
      return {
        documentName: get("document_name") || get("title"),
        recipientName: get("recipient_name") || get("recipient"),
        certificateCode: get("certificate_code") || get("tracking_id"),
        issuedBy: get("issued_by") || org.org_name,
        completedBy: get("completed_by") || org.org_name,
      };
    });
    if (items.length > 2000) return toast.error("Maximum 2,000 certificates allowed per batch");

    setIssuingBulk(true);
    setBulkOutput(null);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "bulk_issue_certificates",
          orgId: org.id,
          storageTier: bulkTier,
          items,
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Bulk issuance failed");
      }
      setBulkOutput(data);
      toast.success(
        data.batchId
          ? `Bulk batch ${data.batchId} queued (${data.total} certificates)`
          : `Issued ${data.processed} certificates`
      );
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Bulk issuance failed");
    } finally {
      setIssuingBulk(false);
    }
  };

  const handleAddProcessStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!org || !stepTrackingId.trim() || !stepStage.trim()) {
      return toast.error("Tracking ID / Document ID and Stage are required");
    }
    setAddingStep(true);
    setStepResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "add_process_step",
          orgId: org.id,
          trackingId: stepTrackingId.trim(),
          stage: stepStage.trim(),
          actorName: stepActorName.trim() || org.org_name,
          actorRole: stepActorRole.trim() || "Operator",
          notes: stepNotes.trim(),
          status: "completed",
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to add process step");
      }
      setStepResult(data);
      toast.success(`Process step "${stepStage}" recorded!`);
      setStepNotes("");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Could not add process step");
    } finally {
      setAddingStep(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setRevoking(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "revoke_document",
          documentId: revokeTarget.id,
          reason: revokeReason.trim() || "Revoked by issuer",
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Revocation failed");
      }
      toast.success("Document revoked on ledger & blockchain");
      setRevokeTarget(null);
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Failed to revoke document");
    } finally {
      setRevoking(false);
    }
  };

  const handleRotateKey = async () => {
    if (!org) return;
    setRotatingKey(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: { action: "rotate_api_key", orgId: org.id },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to rotate API key");
      }
      setRotatedKey(data.apiKey);
      toast.success("New API key generated — save it now!");
      await loadDashboard();
    } catch (err: any) {
      toast.error(err?.message || "Could not rotate API key");
    } finally {
      setRotatingKey(false);
    }
  };

  const filteredDocuments = useMemo(() => {
    const q = docSearch.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (d) =>
        String(d.document_name || "").toLowerCase().includes(q) ||
        String(d.tracking_id || "").toLowerCase().includes(q) ||
        String(d.document_type || "").toLowerCase().includes(q)
    );
  }, [documents, docSearch]);

  if (accessLoading) {
    return (
      <Layout>
        <div className="min-h-screen pt-24 pb-16 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!hasOrgAccess) {
    return null;
  }

  if (!org && isAdmin && !loadingStats) {
    return (
      <Layout>
        <div className="min-h-screen pt-24 pb-16 container mx-auto px-4 max-w-3xl">
          <Card className="p-6 text-center space-y-4">
            <Building2 className="w-10 h-10 text-primary mx-auto" />
            <h1 className="text-xl font-bold">No Organization Linked to This Admin Account</h1>
            <p className="text-sm text-muted-foreground">
              {statsError ||
                "Manage or authorize organizations by email from the Admin Dashboard, or open a specific organization with ?orgId=."}
            </p>
            <Button asChild>
              <Link to="/admin">Go to Admin Organizations Tab</Link>
            </Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const supabaseProjectUrl =
    import.meta.env.VITE_SUPABASE_URL || "https://hkigsjwppfbtkuqhaxsp.supabase.co";
  const renderBackendUrl =
    import.meta.env.VITE_BLOCKCHAIN_BACKEND_URL || "https://growhaz-blockchain-backend.onrender.com";
  const activeOrgRate = org?.price_per_document ?? 99;
  const apiSnippet = `curl -X POST "${renderBackendUrl}/api/v1/certificates/issue" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${rotatedKey || "gh_org_YOUR_API_KEY"}" \\
  -d '{"documentName":"Course Completion Certificate","recipientName":"Om Uikey","issuedBy":"Exam Controller","completedBy":"Registrar","storageTier":"hash_only"}'`;

  const bulkApiSnippet = `curl -X POST "${renderBackendUrl}/api/v1/certificates/bulk-issue" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${rotatedKey || "gh_org_YOUR_API_KEY"}" \\
  -d '{"storageTier":"hash_only","items":[{"documentName":"B.Tech Degree","recipientName":"Student 1","issuedBy":"Registrar"}]}'`;

  const qrApiSnippet = `# Direct PNG/SVG QR Code URL for your certificate template:
${renderBackendUrl}/api/v1/certificates/GHZ-20261214-A1B2C3D4/qr?format=png`;

  const uploadApiSnippet = `curl -X POST "${supabaseProjectUrl}/functions/v1/submit-document-job" \\
  -H "X-API-Key: ${rotatedKey || "gh_org_YOUR_API_KEY"}" \\
  -F "mode=issue" \\
  -F "file=@./certificate.pdf"`;

  return (
    <Layout>
      <Seo
        title={`${org?.org_name || "Organization"} Dashboard — GrowHaz`}
        description="Approved organization certificate issuance, API usage, coin balance, and Arbitrum verification dashboard."
        path="/org-dashboard"
      />
      <div className="min-h-screen pt-20 sm:pt-24 pb-16">
        <div className="container mx-auto px-3 sm:px-4 max-w-7xl space-y-6">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 shrink-0">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-bold">{org?.org_name || "Organization Dashboard"}</h1>
                  <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-500/40">
                    Approved Organization
                  </Badge>
                  {org?.org_type && (
                    <Badge variant="secondary" className="capitalize">
                      {org.org_type}
                    </Badge>
                  )}
                  <Badge variant="outline">Partner Rate: ₹{activeOrgRate}/doc</Badge>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Issue tamper-proof certificates, track verification logs, monitor coins, and manage API keys on Arbitrum One.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {org?.onchain_explorer_url && (
                <Button asChild variant="outline" size="sm">
                  <a href={org.onchain_explorer_url} target="_blank" rel="noreferrer">
                    On-Chain Org Profile <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                  </a>
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={loadDashboard} disabled={loadingStats}>
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loadingStats ? "animate-spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            <Card>
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <Coins className="w-4 h-4 text-primary" />
                  Available Coins
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1 flex items-end justify-between gap-2">
                <div>
                  <div className="text-2xl sm:text-3xl font-bold">{coinBalance}</div>
                  <p className="text-[11px] text-muted-foreground">₹{activeOrgRate} / issued doc</p>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to="/wallet">Add Coins</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <FileBadge2 className="w-4 h-4 text-emerald-700" />
                  Documents Registered
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="text-2xl sm:text-3xl font-bold">{stats.totalRegistered}</div>
                <p className="text-[11px] text-muted-foreground">
                  {stats.totalActive} active • {stats.totalRevoked} revoked
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#134371]" />
                  Documents Verified
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="text-2xl sm:text-3xl font-bold">{stats.totalVerified}</div>
                <p className="text-[11px] text-muted-foreground">Employer &amp; student checks</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="p-4 pb-1">
                <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  API &amp; Server Usage
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-1">
                <div className="text-2xl sm:text-3xl font-bold">{stats.totalApiJobs}</div>
                <p className="text-[11px] text-muted-foreground">
                  {stats.totalCoinsSpent} total coins spent
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Main Tabs */}
          <Tabs defaultValue="issue" className="space-y-4">
            <TabsList className="w-full h-auto grid grid-cols-2 sm:flex sm:flex-wrap justify-start gap-1.5 p-1.5 bg-muted/60 rounded-xl">
              <TabsTrigger value="issue">Issue Documents</TabsTrigger>
              <TabsTrigger value="bulk">Bulk (Up to 2,000)</TabsTrigger>
              <TabsTrigger value="process">Process Steps</TabsTrigger>
              <TabsTrigger value="registered">Registered ({documents.length})</TabsTrigger>
              <TabsTrigger value="verified">Logs ({verificationLogs.length})</TabsTrigger>
              <TabsTrigger value="api">API Keys &amp; Render</TabsTrigger>
            </TabsList>

            {/* Tab 1: Issue Documents */}
            <TabsContent value="issue" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Server-Side File Upload Issuance */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Upload className="w-5 h-5 text-primary" />
                    Upload &amp; Anchor Document File
                  </CardTitle>
                  <CardDescription>
                    Upload PDF, PNG, JPG, DOCX, CSV, or TXT. Extracted &amp; anchored on Arbitrum One at{" "}
                    <strong>₹{activeOrgRate} ({activeOrgRate} coins)</strong>.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleFileIssue} className="space-y-4">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
                        uploadFile ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                      }`}
                    >
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm font-medium">
                        {uploadFile ? uploadFile.name : "Click to select certificate file"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, CSV, TXT, PNG, JPG</p>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.docx,.csv,.txt,.md,.json,.png,.jpg,.jpeg,.webp,.tiff"
                        className="hidden"
                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      />
                    </div>

                    {issuingFile && uploadStage && (
                      <div className="p-3 rounded-lg bg-primary/10 border border-primary/30 text-xs flex items-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
                        <span>{uploadStage}</span>
                      </div>
                    )}

                    <Button type="submit" disabled={!uploadFile || issuingFile} className="w-full">
                      {issuingFile ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-4 h-4 mr-2" />
                      )}
                      {issuingFile ? "Processing..." : `Issue & Anchor on Arbitrum (${activeOrgRate} Coins)`}
                    </Button>
                  </form>

                  {fileIssueResult && (
                    <div className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1.5">
                      <div className="font-semibold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Document Anchored
                      </div>
                      <div>
                        Tracking ID: <code className="font-mono">{fileIssueResult.tracking_id}</code>
                      </div>
                      <div className="flex flex-wrap gap-3 pt-1">
                        {fileIssueResult.document_id && (
                          <Link
                            to={`/verify/${fileIssueResult.document_id}`}
                            className="text-primary hover:underline inline-flex items-center gap-1"
                          >
                            Open Public Verify Page <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                        {fileIssueResult.chain_explorer_url && (
                          <a
                            href={fileIssueResult.chain_explorer_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                          >
                            View on Arbiscan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Structured Certificate Issuer */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-primary" />
                    Quick Issue Certificate + QR Code
                  </CardTitle>
                  <CardDescription>
                    Generate a QR-verifiable certificate directly from student/recipient details ({activeOrgRate} coins).
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={handleStructuredIssue} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        placeholder="Certificate / Course Title *"
                        value={docName}
                        onChange={(e) => setDocName(e.target.value)}
                        required
                      />
                      <select
                        value={docType}
                        onChange={(e) => setDocType(e.target.value)}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="Certificate">Course / Coaching Certificate</option>
                        <option value="Degree">Degree / Marksheet</option>
                        <option value="Experience Letter">Employment / Offer Letter</option>
                        <option value="Compliance">Company Compliance Record</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        placeholder="Student / Recipient Name"
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                      />
                      <Input
                        placeholder="Custom Unique ID (optional)"
                        value={certCode}
                        onChange={(e) => setCertCode(e.target.value)}
                      />
                      <Input
                        placeholder="Issued By (Authorizer)"
                        value={verifiedBy}
                        onChange={(e) => setVerifiedBy(e.target.value)}
                      />
                      <Input
                        placeholder="Completed By"
                        value={completedBy}
                        onChange={(e) => setCompletedBy(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setStorageTier("hash_only")}
                        className={`p-3 rounded-lg border text-left transition ${
                          storageTier === "hash_only"
                            ? "border-primary bg-primary/10"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="font-semibold">₹99 + GST — Hash + Basic Process</div>
                        <div className="text-muted-foreground mt-0.5">
                          Arbitrum hash anchor, QR &amp; timestamps (original stays on your server)
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setStorageTier("onchain_storage")}
                        className={`p-3 rounded-lg border text-left transition ${
                          storageTier === "onchain_storage"
                            ? "border-primary bg-primary/10"
                            : "border-border hover:border-primary/40"
                        }`}
                      >
                        <div className="font-semibold">₹299 + GST — ArDrive + Full Process</div>
                        <div className="text-muted-foreground mt-0.5">
                          Permanent ArDrive storage + Arbitrum block &amp; full audit trail
                        </div>
                      </button>
                    </div>

                    <Button type="submit" disabled={issuingCert} className="w-full">
                      {issuingCert ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <QrCode className="w-4 h-4 mr-2" />}
                      {issuingCert
                        ? "Anchoring..."
                        : `Issue Certificate & QR (${storageTier === "onchain_storage" ? 299 : 99} Coins + GST)`}
                    </Button>
                  </form>

                  {issuedCertResult && (
                    <div className="p-4 rounded-xl bg-primary/5 border border-primary/30 flex flex-col sm:flex-row items-center gap-4">
                      <div className="p-2 bg-white rounded-lg shrink-0">
                        <QRCodeSVG value={issuedCertResult.verifyUrl} size={108} />
                      </div>
                      <div className="space-y-1 text-xs flex-1 min-w-0">
                        <div className="font-semibold text-sm text-primary">QR Ready for Verification</div>
                        <div>
                          Tracking ID: <code className="font-mono">{issuedCertResult.trackingId}</code>
                        </div>
                        <div className="flex flex-wrap gap-3 pt-1">
                          <Link
                            to={`/verify/${issuedCertResult.documentId}`}
                            className="text-primary hover:underline inline-flex items-center gap-1"
                          >
                            Public Verify Page <ExternalLink className="w-3 h-3" />
                          </Link>
                          {issuedCertResult.explorerUrl && (
                            <a
                              href={issuedCertResult.explorerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                            >
                              Arbiscan Tx <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 1b: Bulk Issue up to 2,000 Certificates */}
            <TabsContent value="bulk">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-primary" />
                    Bulk Certificate Issuance (100 – 2,000 Certificates)
                  </CardTitle>
                  <CardDescription>
                    Paste CSV rows (or use the Bulk API endpoint) to generate unique tracking IDs, QR codes, and Arbitrum One anchors.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={handleBulkCsvIssue} className="space-y-4">
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setBulkTier("hash_only")}
                        className={`px-3 py-2 rounded-lg border ${
                          bulkTier === "hash_only" ? "border-primary bg-primary/10 font-semibold" : "border-border"
                        }`}
                      >
                        Hash + Basic Process (₹99 + GST / cert)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBulkTier("onchain_storage")}
                        className={`px-3 py-2 rounded-lg border ${
                          bulkTier === "onchain_storage" ? "border-primary bg-primary/10 font-semibold" : "border-border"
                        }`}
                      >
                        ArDrive Storage + Full Process (₹299 + GST / cert)
                      </button>
                    </div>
                    <textarea
                      rows={6}
                      value={bulkCsvText}
                      onChange={(e) => setBulkCsvText(e.target.value)}
                      className="w-full rounded-md border border-input bg-background p-3 font-mono text-xs"
                    />
                    <Button type="submit" disabled={issuingBulk}>
                      {issuingBulk ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                      {issuingBulk ? "Dispatching Batch..." : "Issue Batch with Unique IDs & QR"}
                    </Button>
                  </form>

                  {bulkOutput && (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-2">
                      <div className="font-semibold text-emerald-700">
                        {bulkOutput.batchId
                          ? `Batch Queued: ${bulkOutput.batchId} (${bulkOutput.total} certificates)`
                          : `Issued ${bulkOutput.processed} certificates`}
                      </div>
                      {Array.isArray(bulkOutput.results) && bulkOutput.results.slice(0, 10).map((r: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between gap-2 border-b border-border/50 pb-1">
                          <code className="font-mono">{r.trackingId}</code>
                          <Link to={`/verify/${encodeURIComponent(r.trackingId)}`} className="text-primary hover:underline">
                            Verify Link
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 1c: Process Lifecycle Tracker */}
            <TabsContent value="process">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-primary" />
                    Record Process Lifecycle Step (Issued / Approved / Bought / Delivered)
                  </CardTitle>
                  <CardDescription>
                    Append an auditable actor + timestamp milestone to any existing certificate or workflow on Arbitrum One.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={handleAddProcessStep} className="space-y-3 max-w-2xl">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        placeholder="Certificate / Tracking ID or UUID *"
                        value={stepTrackingId}
                        onChange={(e) => setStepTrackingId(e.target.value)}
                        required
                      />
                      <select
                        value={stepStage}
                        onChange={(e) => setStepStage(e.target.value)}
                        className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="Issued">Issued</option>
                        <option value="Approved">Approved</option>
                        <option value="Completed">Completed</option>
                        <option value="Bought / Procured">Bought / Procured</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Quality Verified">Quality Verified</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        placeholder="Actor Name (e.g. Dr. Mehta)"
                        value={stepActorName}
                        onChange={(e) => setStepActorName(e.target.value)}
                      />
                      <Input
                        placeholder="Actor Role (e.g. Approver / Logistics / Buyer)"
                        value={stepActorRole}
                        onChange={(e) => setStepActorRole(e.target.value)}
                      />
                    </div>
                    <Input
                      placeholder="Notes / Batch Reference"
                      value={stepNotes}
                      onChange={(e) => setStepNotes(e.target.value)}
                    />
                    <Button type="submit" disabled={addingStep}>
                      {addingStep ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                      {addingStep ? "Recording Step..." : "Record Process Step"}
                    </Button>
                  </form>

                  {stepResult && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs">
                      Step recorded on ledger{stepResult.txHash ? ` • Arbitrum Tx: ${stepResult.txHash}` : ""}.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Registered Documents */}
            <TabsContent value="registered">
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle>Registered Documents</CardTitle>
                    <CardDescription>All certificates and documents issued under {org?.org_name}</CardDescription>
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search name or tracking ID..."
                      value={docSearch}
                      onChange={(e) => setDocSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredDocuments.length === 0 ? (
                    <div className="text-center py-10 text-sm text-muted-foreground">
                      No registered documents found yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Document</TableHead>
                            <TableHead>Tracking ID</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Issued</TableHead>
                            <TableHead>Proof Links</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {filteredDocuments.map((doc) => {
                            const isRevoked = doc.status === "revoked" || !!doc.revoked_at;
                            return (
                              <TableRow key={doc.id}>
                                <TableCell className="font-medium">
                                  <div>{doc.document_name}</div>
                                  <div className="text-xs text-muted-foreground">{doc.document_type || "document"}</div>
                                </TableCell>
                                <TableCell>
                                  <code className="text-xs font-mono">{doc.tracking_id || "—"}</code>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    className={
                                      isRevoked
                                        ? "bg-destructive/20 text-destructive border-destructive/40"
                                        : "bg-emerald-500/20 text-emerald-700 border-emerald-500/40"
                                    }
                                  >
                                    {isRevoked ? "Revoked" : "Authentic"}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : "—"}
                                </TableCell>
                                <TableCell className="text-xs space-x-3">
                                  <Link to={`/verify/${doc.id}`} className="text-primary hover:underline">
                                    Verify Page
                                  </Link>
                                  {doc.chain_explorer_url && (
                                    <a
                                      href={doc.chain_explorer_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-emerald-700 hover:underline"
                                    >
                                      Arbiscan
                                    </a>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  {!isRevoked && (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => {
                                        setRevokeTarget(doc);
                                        setRevokeReason("Revoked by issuing organization");
                                      }}
                                      className="text-destructive border-destructive/40 hover:bg-destructive/10"
                                    >
                                      <Ban className="w-3.5 h-3.5 mr-1" /> Revoke
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 3: Verification Logs */}
            <TabsContent value="verified">
              <Card>
                <CardHeader>
                  <CardTitle>Verification Logs</CardTitle>
                  <CardDescription>Checks performed against your organization&apos;s documents</CardDescription>
                </CardHeader>
                <CardContent>
                  {verificationLogs.length === 0 ? (
                    <div className="text-center py-10 text-sm text-muted-foreground">
                      No verification checks recorded yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Uploaded File</TableHead>
                            <TableHead>Verdict</TableHead>
                            <TableHead>Score</TableHead>
                            <TableHead>File Hash Match</TableHead>
                            <TableHead>Checked At</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {verificationLogs.map((log) => (
                            <TableRow key={log.id}>
                              <TableCell className="font-medium">{log.document_name}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {log.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {log.verification_score != null ? `${log.verification_score}%` : "—"}
                              </TableCell>
                              <TableCell>
                                {log.file_hash_match ? "Exact Bytes" : "Content / OCR"}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {log.created_at ? new Date(log.created_at).toLocaleString() : "—"}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 4: API Keys & Usage */}
            <TabsContent value="api" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-primary" />
                    API Key &amp; Usage Summary
                  </CardTitle>
                  <CardDescription>
                    Use <code>X-API-Key</code> from your college ERP, LMS, or company backend to issue and verify documents automatically.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-lg bg-muted/40 border border-border">
                      <span className="text-muted-foreground block">Current Key Prefix</span>
                      <code className="font-mono text-sm font-semibold">{org?.api_key_prefix || "—"}</code>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/40 border border-border">
                      <span className="text-muted-foreground block">Billing Rate</span>
                      <span className="text-sm font-semibold">₹{activeOrgRate} ({activeOrgRate} coins) / doc</span>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/40 border border-border">
                      <span className="text-muted-foreground block">Server API Jobs</span>
                      <span className="text-sm font-semibold">{jobs.length} total jobs</span>
                    </div>
                  </div>

                  <div>
                    <Button onClick={handleRotateKey} disabled={rotatingKey} variant="outline">
                      {rotatingKey ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4 mr-2" />
                      )}
                      Rotate API Key
                    </Button>
                  </div>

                  {rotatedKey && (
                    <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/40 space-y-2">
                      <div className="text-xs font-semibold text-emerald-700">
                        New API Key (shown once — store securely):
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-background px-2.5 py-1.5 rounded border border-border flex-1 break-all">
                          {rotatedKey}
                        </code>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(rotatedKey);
                            setCopiedKey(true);
                            toast.success("API key copied!");
                            setTimeout(() => setCopiedKey(false), 2000);
                          }}
                        >
                          {copiedKey ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                        </Button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-primary" />
                      Structured Certificate API Example
                    </div>
                    <pre className="text-[11px] overflow-x-auto p-3 rounded-lg bg-[#F4F7FA] text-emerald-700 border border-border">
                      {apiSnippet}
                    </pre>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-primary" />
                      Bulk Issuance API (Up to 2,000 Certificates / Batch)
                    </div>
                    <pre className="text-[11px] overflow-x-auto p-3 rounded-lg bg-[#F4F7FA] text-emerald-700 border border-border">
                      {bulkApiSnippet}
                    </pre>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-primary" />
                      Direct QR Code Image Endpoint (Embed in PDFs / Websites)
                    </div>
                    <pre className="text-[11px] overflow-x-auto p-3 rounded-lg bg-[#F4F7FA] text-emerald-700 border border-border">
                      {qrApiSnippet}
                    </pre>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-primary" />
                      Server-Side File Upload API Example (PDF / Image / DOCX)
                    </div>
                    <pre className="text-[11px] overflow-x-auto p-3 rounded-lg bg-[#F4F7FA] text-emerald-700 border border-border">
                      {uploadApiSnippet}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Revoke Dialog */}
      <Dialog open={!!revokeTarget} onOpenChange={(open) => !open && setRevokeTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke Document</DialogTitle>
            <DialogDescription>
              Revoking <strong>{revokeTarget?.document_name}</strong> ({revokeTarget?.tracking_id}) marks it invalid on both the ledger and Arbitrum smart contract.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <label className="text-xs font-medium">Reason for revocation</label>
            <Input value={revokeReason} onChange={(e) => setRevokeReason(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmRevoke} disabled={revoking}>
              {revoking ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
              Confirm Revoke
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
