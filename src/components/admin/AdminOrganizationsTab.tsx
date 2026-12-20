import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Link } from "react-router-dom";

interface AdminOrgRow {
  id: string;
  user_id: string;
  org_name: string;
  org_type: string;
  pricing_tier: string;
  price_per_document: number;
  domain: string;
  registration_number: string;
  contact_email: string;
  owner_email: string;
  owner_name: string;
  documents_count: number;
  api_key_prefix: string;
  status: string;
  onchain_profile_tx: string;
  onchain_explorer_url: string;
  created_at: string;
}

export function AdminOrganizationsTab() {
  const [orgs, setOrgs] = useState<AdminOrgRow[]>([]);
  const [loading, setLoading] = useState(false);

  // Grant form
  const [email, setEmail] = useState("");
  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState("coaching");
  const [pricingTier, setPricingTier] = useState<"partner_org" | "partner_company">("partner_org");
  const [customPrice, setCustomPrice] = useState("");
  const [domain, setDomain] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [generatedApiKey, setGeneratedApiKey] = useState("");
  const [grantedEmail, setGrantedEmail] = useState("");
  const [copied, setCopied] = useState(false);
  const [busyOrgId, setBusyOrgId] = useState<string | null>(null);

  const loadOrgs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: { action: "admin_list_orgs" },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to load organizations");
      }
      setOrgs(data.organizations || []);
    } catch (err: any) {
      toast.error(err?.message || "Could not load organizations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrgs();
  }, [loadOrgs]);

  const handleGrantByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !orgName.trim()) {
      return toast.error("User email and organization name are required");
    }
    setSubmitting(true);
    setGeneratedApiKey("");
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: {
          action: "admin_grant_org_by_email",
          email: email.trim(),
          orgName: orgName.trim(),
          orgType,
          pricingTier,
          pricePerDocument: customPrice.trim() ? Number(customPrice.trim()) : undefined,
          domain: domain.trim(),
          registrationNumber: regNumber.trim(),
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to authorize organization");
      }
      toast.success(`Approved & unlocked Organization Dashboard for ${data.userEmail || email}`);
      if (data.apiKey) {
        setGeneratedApiKey(data.apiKey);
        setGrantedEmail(data.userEmail || email);
      }
      setEmail("");
      setOrgName("");
      setCustomPrice("");
      setDomain("");
      setRegNumber("");
      await loadOrgs();
    } catch (err: any) {
      toast.error(err?.message || "Authorization failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (org: AdminOrgRow, approve: boolean) => {
    setBusyOrgId(org.id);
    try {
      const { data, error } = await supabase.functions.invoke("org-trust-api", {
        body: { action: "approve_org", orgId: org.id, approve },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to update organization");
      }
      toast.success(approve ? `${org.org_name} approved & anchored` : `${org.org_name} suspended`);
      await loadOrgs();
    } catch (err: any) {
      toast.error(err?.message || "Action failed");
    } finally {
      setBusyOrgId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <UserCheck className="w-5 h-5 text-primary" />
            Grant Organization Access by Email
          </CardTitle>
          <CardDescription>
            When a coaching institute, college, or company contacts you, enter their signed-up email here to unlock their Organization Dashboard, set partner pricing, and anchor them on Arbitrum One.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleGrantByEmail} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <Input
                type="email"
                placeholder="User Account Email *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <Input
                placeholder="Organization / Coaching / Company Name *"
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
                <option value="coaching">Coaching Institute</option>
                <option value="institute">Training Institute</option>
                <option value="college">College / University</option>
                <option value="company">Company / Reseller</option>
                <option value="government">Government / Public Body</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select
                value={pricingTier}
                onChange={(e) => setPricingTier(e.target.value as "partner_org" | "partner_company")}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm md:col-span-2"
              >
                <option value="partner_org">Partner Org Tier (Coaching / College) — ₹59 / doc</option>
                <option value="partner_company">Partner Company Tier (Reseller) — ₹69 / doc</option>
              </select>
              <Input
                type="number"
                min={0}
                placeholder="Custom ₹/doc (optional)"
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
              />
              <Input
                placeholder="Domain (optional)"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Input
                placeholder="Reg. / CIN / AICTE ID (optional)"
                value={regNumber}
                onChange={(e) => setRegNumber(e.target.value)}
                className="max-w-xs"
              />
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                )}
                {submitting ? "Approving & Anchoring..." : "Approve & Enable Org Dashboard"}
              </Button>
            </div>
          </form>

          {generatedApiKey && (
            <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/40 space-y-2">
              <div className="text-xs font-semibold text-emerald-700">
                API Key generated for {grantedEmail} (shown once — they can also rotate it inside their Org Dashboard):
              </div>
              <div className="flex items-center gap-2">
                <code className="text-xs bg-background px-2.5 py-1.5 rounded border border-border flex-1 break-all">
                  {generatedApiKey}
                </code>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedApiKey);
                    setCopied(true);
                    toast.success("Copied API key");
                    setTimeout(() => setCopied(false), 2000);
                  }}
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              Authorized Organizations ({orgs.length})
            </CardTitle>
            <CardDescription>Manage approved coaching institutes, colleges, and partner companies</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={loadOrgs} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {loading && orgs.length === 0 ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : orgs.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              No organizations authorized yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Organization</TableHead>
                    <TableHead>Owner Email</TableHead>
                    <TableHead>Tier &amp; Rate</TableHead>
                    <TableHead>Docs Issued</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Chain / Dashboard</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgs.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <div className="font-medium">{o.org_name}</div>
                        <div className="text-xs text-muted-foreground capitalize">
                          {o.org_type} • <code>{o.api_key_prefix}</code>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>{o.owner_email || "—"}</div>
                        {o.owner_name && <div className="text-muted-foreground">{o.owner_name}</div>}
                      </TableCell>
                      <TableCell className="text-xs">
                        <Badge variant="outline">₹{o.price_per_document}/doc</Badge>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{o.pricing_tier}</div>
                      </TableCell>
                      <TableCell className="font-medium">{o.documents_count}</TableCell>
                      <TableCell>
                        <Badge
                          className={
                            o.status === "verified"
                              ? "bg-emerald-500/20 text-emerald-700 border-emerald-500/40"
                              : o.status === "suspended"
                              ? "bg-destructive/20 text-destructive border-destructive/40"
                              : "bg-amber-500/20 text-amber-700 border-amber-500/40"
                          }
                        >
                          {o.status === "verified"
                            ? "Verified"
                            : o.status === "suspended"
                            ? "Suspended"
                            : "Pending Review"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs space-x-2">
                        <Link
                          to={`/org-dashboard?orgId=${o.id}`}
                          className="text-primary hover:underline inline-flex items-center gap-1"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </Link>
                        {o.onchain_explorer_url && (
                          <a
                            href={o.onchain_explorer_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 hover:underline inline-flex items-center gap-1"
                          >
                            Arbiscan <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {o.status === "verified" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyOrgId === o.id}
                            onClick={() => handleToggleStatus(o, false)}
                            className="text-destructive border-destructive/40"
                          >
                            {busyOrgId === o.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <>
                                <ShieldAlert className="w-3.5 h-3.5 mr-1" /> Suspend
                              </>
                            )}
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={busyOrgId === o.id}
                            onClick={() => handleToggleStatus(o, true)}
                          >
                            {busyOrgId === o.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              "Approve"
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
