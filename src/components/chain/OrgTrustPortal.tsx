import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  FileBadge2,
  KeyRound,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface TrustOrg {
  id: string;
  org_name: string;
  org_type: string;
  pricing_tier?: string;
  price_per_document?: number;
  domain: string;
  registration_number: string;
  contact_email: string;
  api_key_prefix: string;
  status: string;
  onchain_profile_tx: string;
  onchain_profile_block: number | null;
  onchain_explorer_url: string;
  relayer_address: string;
  created_at: string;
}

interface IssuedCertResult {
  documentId: string;
  trackingId: string;
  verifyUrl: string;
  verifiedBy: string;
  txHash: string;
  blockNumber: number | null;
  explorerUrl: string;
  contractAddress: string;
  network: string;
}

export function OrgTrustPortal() {
  const [orgs, setOrgs] = useState<TrustOrg[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Registration form
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("college");
  const [pricingTier, setPricingTier] = useState<"partner_org" | "partner_company">("partner_org");
  const [domain, setDomain] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [registering, setRegistering] = useState(false);
  const [newApiKey, setNewApiKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);

  // Gasless certificate issuance form
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [docName, setDocName] = useState("");
  const [docType, setDocType] = useState("Certificate");
  const [recipientName, setRecipientName] = useState("");
  const [certCode, setCertCode] = useState("");
  const [verifiedBy, setVerifiedBy] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [issuedResult, setIssuedResult] = useState<IssuedCertResult | null>(null);

  const loadOrgs = async () => {
    setLoadingOrgs(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        setIsLoggedIn(false);
        setLoadingOrgs(false);
        return;
      }
      setIsLoggedIn(true);
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: { action: "list_orgs" },
      });
      if (!error && data?.organizations) {
        setOrgs(data.organizations);
        if (data.organizations.length > 0 && !selectedOrgId) {
          setSelectedOrgId(data.organizations[0].id);
        }
      }
    } catch {
      // ignore if user not signed in
    } finally {
      setLoadingOrgs(false);
    }
  };

  useEffect(() => {
    loadOrgs();
  }, []);

  const handleRegisterOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim()) {
      toast.error("Please enter your organization or college name.");
      return;
    }
    setRegistering(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "register_org",
          orgName: orgName.trim(),
          orgType,
          pricingTier,
          domain: domain.trim(),
          registrationNumber: regNumber.trim(),
          contactEmail: contactEmail.trim(),
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Registration failed");
      }
      setNewApiKey(data.apiKey || "");
      toast.success(
        data.pendingApproval
          ? "Organization submitted for admin KYC approval!"
          : "Organization registered & anchored on blockchain (gasless)!"
      );
      setOrgName("");
      setDomain("");
      setRegNumber("");
      setContactEmail("");
      await loadOrgs();
      if (data.organization?.id) setSelectedOrgId(data.organization.id);
    } catch (err: any) {
      toast.error(err?.message || "Please sign in first to register an organization.");
    } finally {
      setRegistering(false);
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) {
      toast.error("Please enter a certificate or document title.");
      return;
    }
    setIssuing(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "issue_certificate",
          orgId: selectedOrgId || undefined,
          documentName: docName.trim(),
          documentType: docType,
          recipientName: recipientName.trim(),
          certificateCode: certCode.trim(),
          verifiedBy: verifiedBy.trim(),
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Issuance failed");
      }
      setIssuedResult(data);
      toast.success("Certificate anchored & QR code ready!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to issue certificate.");
    } finally {
      setIssuing(false);
    }
  };

  const copyApiKey = () => {
    if (!newApiKey) return;
    navigator.clipboard.writeText(newApiKey);
    setCopiedKey(true);
    toast.success("API key copied!");
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const supabaseProjectUrl = import.meta.env.VITE_SUPABASE_URL || "https://hkigsjwppfbtkuqhaxsp.supabase.co";
  const curlSnippet = `curl -X POST "${supabaseProjectUrl}/functions/v1/org-trust-api" \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${newApiKey || "gh_org_YOUR_API_KEY"}" \\
  -d '{"action":"issue_certificate","documentName":"B.Tech Degree Certificate","recipientName":"Aarav Sharma","certificateCode":"CERT-2026-001","verifiedBy":"Registrar Office"}'`;

  return (
    <Card className="p-5 sm:p-6 border-primary/30 bg-white/95 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Zero Wallet / Gasless Backend Relayer
          </div>
          <h2 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Organization, College &amp; Company Trust API Portal
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-3xl">
            Register your company, college, or institution once—our backend agent creates your
            on-chain profile, pays all blockchain gas fees automatically, and gives you an API key
            to issue QR-verified certificates and auditable process steps.
          </p>
        </div>
        {!isLoggedIn && (
          <Button asChild size="sm" className="shrink-0">
            <Link to="/auth">Sign In to Register Org</Link>
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Gasless Organization Registration */}
        <div className="space-y-4 p-4 sm:p-5 rounded-xl bg-background/60 border border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-base flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-primary" />
              1. Register Organization &amp; Get API Key
            </h3>
            <Badge variant="outline" className="text-[11px]">No MetaMask Needed</Badge>
          </div>

          <form onSubmit={handleRegisterOrg} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Organization / College / Company Name *"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                required
              />
              <select
                value={orgType}
                onChange={(e) => {
                  const val = e.target.value;
                  setOrgType(val);
                  setPricingTier(val === "company" ? "partner_company" : "partner_org");
                }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="college">College / University</option>
                <option value="company">Company / Enterprise</option>
                <option value="institute">Coaching / Training Institute</option>
                <option value="government">Government / Public Body</option>
              </select>
            </div>
            <div>
              <select
                value={pricingTier}
                onChange={(e) => setPricingTier(e.target.value as "partner_org" | "partner_company")}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="partner_org">Collaborating Institute / Org Tier — ₹59 / document</option>
                <option value="partner_company">Collaborating Company / Reseller Tier — ₹69 / document</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                placeholder="Website Domain (e.g. mit.edu)"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
              <Input
                placeholder="Reg. / CIN / AICTE ID"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
              />
              <Input
                type="email"
                placeholder="Official Email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={registering || !isLoggedIn} className="w-full sm:w-auto gap-2">
              {registering ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              {registering ? "Creating On-Chain Profile..." : "Register & Generate API Key"}
            </Button>
          </form>

          {newApiKey && (
            <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 space-y-2">
              <div className="text-xs font-semibold text-emerald-700">
                Save your Organization API Key now (shown once):
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-background/80 px-2.5 py-1.5 rounded border border-border flex-1 break-all">
                  {newApiKey}
                </code>
                <Button type="button" size="sm" variant="outline" onClick={copyApiKey}>
                  {copiedKey ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          )}

          {loadingOrgs ? (
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading registered organizations...
            </div>
          ) : orgs.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Your Registered Organizations ({orgs.length})
              </div>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {orgs.map((o) => (
                  <div key={o.id} className="p-3 rounded-lg border border-border bg-white/95 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold flex items-center gap-2 flex-wrap">
                        {o.org_name}
                        <Badge variant="secondary" className="capitalize text-[10px]">{o.org_type}</Badge>
                        {o.price_per_document != null && (
                          <Badge variant="outline" className="text-[10px]">₹{o.price_per_document}/doc</Badge>
                        )}
                        <Badge
                          className={`text-[10px] ${
                            o.status === "verified"
                              ? "bg-emerald-500/20 text-emerald-700 border-emerald-500/40"
                              : o.status === "suspended"
                              ? "bg-destructive/20 text-destructive border-destructive/40"
                              : "bg-amber-500/20 text-amber-700 border-amber-500/40"
                          }`}
                        >
                          {o.status === "verified"
                            ? "Verified"
                            : o.status === "suspended"
                            ? "Suspended"
                            : "Pending Approval"}
                        </Badge>
                      </div>
                      <div className="text-muted-foreground mt-0.5">
                        API Key: <code>{o.api_key_prefix}</code>
                        {o.domain ? ` • ${o.domain}` : ""}
                      </div>
                    </div>
                    {o.onchain_explorer_url ? (
                      <a
                        href={o.onchain_explorer_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline shrink-0"
                      >
                        On-Chain Profile <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">Ledger Verified</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Gasless Certificate Issuance + QR Code */}
        <div className="space-y-4 p-4 sm:p-5 rounded-xl bg-background/60 border border-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-base flex items-center gap-2">
              <FileBadge2 className="w-4 h-4 text-primary" />
              2. Issue Certificate / Document &amp; QR Code
            </h3>
            <Badge variant="outline" className="text-[11px]">Gas Paid by Growhaz</Badge>
          </div>

          <form onSubmit={handleIssueCertificate} className="space-y-3">
            {orgs.length > 0 && (
              <select
                value={selectedOrgId}
                onChange={(e) => setSelectedOrgId(e.target.value)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                {orgs.map((o) => (
                  <option key={o.id} value={o.id}>
                    Issuer: {o.org_name} ({o.org_type})
                  </option>
                ))}
              </select>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                placeholder="Certificate / Document Title *"
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                required
              />
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Certificate">Academic / Course Certificate</option>
                <option value="Degree">Degree / Marksheet</option>
                <option value="Experience Letter">Employment / Offer Letter</option>
                <option value="Compliance">Company Compliance / Audit</option>
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                placeholder="Recipient / Student Name"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
              />
              <Input
                placeholder="Certificate / Roll ID"
                value={certCode}
                onChange={(e) => setCertCode(e.target.value)}
              />
              <Input
                placeholder="Verified By (e.g. Dean / HR)"
                value={verifiedBy}
                onChange={(e) => setVerifiedBy(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={issuing || !isLoggedIn} className="w-full sm:w-auto gap-2">
              {issuing ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
              {issuing ? "Anchoring & Generating QR..." : "Issue & Anchor Gaslessly"}
            </Button>
          </form>

          {issuedResult && (
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/30 flex flex-col sm:flex-row items-center gap-4">
              <div className="p-2.5 bg-white rounded-lg shrink-0">
                <QRCodeSVG value={issuedResult.verifyUrl} size={116} />
              </div>
              <div className="space-y-1.5 text-xs flex-1 min-w-0">
                <div className="font-semibold text-sm flex items-center gap-1.5 text-primary">
                  <ShieldCheck className="w-4 h-4" /> Ready for Public QR Verification
                </div>
                <div>
                  <span className="text-muted-foreground">Tracking ID:</span>{" "}
                  <code>{issuedResult.trackingId}</code>
                </div>
                <div>
                  <span className="text-muted-foreground">Verified By:</span>{" "}
                  <strong>{issuedResult.verifiedBy}</strong>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Link
                    to={`/verify/${issuedResult.documentId}`}
                    className="text-primary font-medium inline-flex items-center gap-1 hover:underline"
                  >
                    Open Public Verify Page <ExternalLink className="w-3 h-3" />
                  </Link>
                  {issuedResult.explorerUrl && (
                    <a
                      href={issuedResult.explorerUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-emerald-700 font-medium inline-flex items-center gap-1 hover:underline"
                    >
                      View on Blockchain Explorer <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. Developer API Integration Snippet */}
      <div className="p-4 rounded-xl bg-background/70 border border-border space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5 text-primary" />
            Multi-Organization REST API (Issue Certificates from College ERP / Company Backend)
          </span>
          <Badge variant="secondary" className="text-[10px]">POST /functions/v1/org-trust-api</Badge>
        </div>
        <pre className="text-[11px] overflow-x-auto p-3 rounded-lg bg-[#F4F7FA] text-emerald-700 border border-border/60">
          {curlSnippet}
        </pre>
      </div>
    </Card>
  );
}
