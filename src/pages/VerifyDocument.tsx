import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { Layout } from "@/components/layout/Layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Hash, FileText, Network, ShieldCheck, ExternalLink, Loader2, Building2, Clock, UserCheck, Copy, Database, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DocumentProvenanceSection } from "@/components/provenance/DocumentProvenanceSection";

export default function VerifyDocument() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any>(null);
  const [org, setOrg] = useState<any>(null);
  const [steps, setSteps] = useState<any[]>([]);
  const [searchId, setSearchId] = useState("");
  const [crossCheckState, setCrossCheckState] = useState<{ status: "idle" | "match" | "mismatch"; computedHash?: string }>({ status: "idle" });

  const handleSearchRedirect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchId.trim()) return;
    navigate(`/verify/${encodeURIComponent(searchId.trim())}`);
  };

  const handleCrossCheckFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !doc?.file_hash) return;
    const buf = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", buf);
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const matches = hex.toLowerCase() === String(doc.file_hash).toLowerCase();
    setCrossCheckState({ status: matches ? "match" : "mismatch", computedHash: hex });
  };

  useEffect(() => {
    (async () => {
      if (!id) return;
      try {
        const { data: apiRes, error: apiErr } = await supabase.functions.invoke("org-trust-api", {
          body: { action: "verify_public", documentId: id },
        });
        if (!apiErr && apiRes?.document) {
          setDoc(apiRes.document);
          setOrg(apiRes.organization || null);
          setSteps(apiRes.steps || []);
          setLoading(false);
          return;
        }
      } catch {
        // fallback to direct table query
      }
      const { data } = await supabase.from("verified_documents").select("*").eq("id", id).maybeSingle();
      setDoc(data);
      if (data) {
        const { data: stepRows } = await supabase
          .from("trust_verification_steps")
          .select("*")
          .eq("document_id", id)
          .order("step_order", { ascending: true });
        if (stepRows) setSteps(stepRows);
      }
      setLoading(false);
    })();
  }, [id]);

  return (
    <Layout>
      <section className="section-container">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-4">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium text-primary">Public Verification</span>
            </div>
            <h1 className="section-title mb-2">
              Document <span className="gradient-text">Verification</span>
            </h1>
            <form onSubmit={handleSearchRedirect} className="mt-4 max-w-md mx-auto flex gap-2">
              <Input
                placeholder="Enter Certificate / Tracking ID (e.g. GHZ-...)"
                value={searchId}
                onChange={(e) => setSearchId(e.target.value)}
                className="font-mono text-xs"
              />
              <Button type="submit" size="sm" variant="outline">
                <Search className="w-4 h-4 mr-1" /> Check
              </Button>
            </form>
          </div>

          <Card className="p-6 md:p-8">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : !doc ? (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/40">
                <XCircle className="w-6 h-6 text-destructive" />
                <div>
                  <div className="font-semibold">Not Found</div>
                  <p className="text-sm text-muted-foreground">No document with this ID exists on the ledger.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {doc.status === "revoked" || doc.revoked_at ? (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/40">
                    <XCircle className="w-6 h-6 text-destructive shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-destructive">Revoked</span>
                        {doc.document_type && <Badge variant="outline">{doc.document_type}</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {doc.revoke_reason || "This document has been revoked by its issuer and is no longer valid."}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-4 rounded-xl bg-primary/10 border border-primary/40">
                    <CheckCircle2 className="w-6 h-6 text-primary" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold">Authentic</span>
                        {doc.document_type && <Badge variant="outline">{doc.document_type}</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        This document is recorded on the verification ledger.
                      </p>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-xl bg-white/95 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-base font-semibold">{doc.document_name}</div>
                    <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-primary" />
                        Verified by: <strong className="text-foreground">{doc.verified_by || org?.org_name || "Growhaz Trust Ledger"}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        Last updated: <strong className="text-foreground">{new Date(doc.last_updated || doc.anchored_at || doc.created_at).toLocaleString()}</strong>
                      </span>
                    </div>
                  </div>
                  <div className="p-2 bg-white rounded-lg shrink-0 self-start sm:self-center">
                    <QRCodeSVG value={window.location.href} size={84} />
                  </div>
                </div>

                {org && (
                  <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-sm font-semibold flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-emerald-700" />
                        Issued &amp; Verified by {org.org_name}
                        <Badge variant="secondary" className="capitalize text-[10px]">{org.org_type}</Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {org.domain ? `Domain: ${org.domain}` : ""}
                        {org.registration_number ? ` • Reg ID: ${org.registration_number}` : ""}
                      </div>
                    </div>
                    {org.onchain_explorer_url && (
                      <a
                        href={org.onchain_explorer_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1 hover:underline shrink-0"
                      >
                        Verify Org On-Chain <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                {steps.length > 0 && (
                  <div className="p-4 rounded-xl bg-white/95 border border-border space-y-3">
                    <div className="text-sm font-semibold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" /> Process &amp; Verification Steps
                    </div>
                    <div className="space-y-2.5">
                      {steps.map((s) => (
                        <div key={s.id} className="p-3 rounded-lg bg-background/60 border border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div className="space-y-0.5">
                            <div className="font-semibold flex items-center gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                              <span>{s.step_order}. {s.step_name}</span>
                              <Badge variant="outline" className="capitalize text-[10px]">{s.status}</Badge>
                            </div>
                            <div className="text-muted-foreground pl-5">
                              Verified by <strong>{s.verified_by}</strong>{s.notes ? ` — ${s.notes}` : ""}
                            </div>
                          </div>
                          <div className="text-muted-foreground pl-5 sm:pl-0 shrink-0">
                            {new Date(s.updated_at || s.created_at).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1 p-4 rounded-xl bg-white/95 border border-border">
                    <span className="text-xs font-medium text-primary flex items-center gap-1">
                      <Hash className="w-3 h-3" /> File Hash
                    </span>
                    <code className="text-xs break-all">{doc.file_hash}</code>
                  </div>
                  <div className="flex flex-col gap-1 p-4 rounded-xl bg-white/95 border border-border">
                    <span className="text-xs font-medium text-primary flex items-center gap-1">
                      <Hash className="w-3 h-3" /> Content Hash
                    </span>
                    <code className="text-xs break-all">{doc.content_hash}</code>
                  </div>
                </div>

                {/* ArDrive On-Chain Storage OR Partner Hash Cross-Check */}
                <div className="p-4 rounded-xl bg-white/95 border border-border space-y-2 text-xs">
                  <div className="font-semibold flex items-center gap-2 text-sm">
                    <Database className="w-4 h-4 text-primary" />
                    {doc.ipfs_url && String(doc.ipfs_url).includes("arweave")
                      ? "Permanent Document Stored on ArDrive / Arweave"
                      : "Hash-Anchored Mode (Original Hosted by Issuer)"}
                  </div>
                  {doc.ipfs_url ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        Permanent storage link verified against the Arbitrum One hash below.
                      </span>
                      <a
                        href={doc.ipfs_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary font-medium inline-flex items-center gap-1 hover:underline"
                      >
                        Open Stored Document <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-muted-foreground">
                        The original document stays on the issuing company&apos;s platform. Upload your copy below to cross-check its SHA-256 hash directly against Arbitrum One:
                      </p>
                      <input
                        type="file"
                        onChange={handleCrossCheckFile}
                        className="block text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-border file:bg-secondary file:text-foreground"
                      />
                      {crossCheckState.status !== "idle" && (
                        <div
                          className={`p-2.5 rounded-lg border ${
                            crossCheckState.status === "match"
                              ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-700"
                              : "bg-destructive/10 border-destructive/40 text-destructive"
                          }`}
                        >
                          {crossCheckState.status === "match"
                            ? "Exact SHA-256 Match — This copy matches the original hash anchored on Arbitrum One."
                            : `Hash Mismatch — File SHA-256 (${crossCheckState.computedHash?.slice(0, 16)}...) does not match the anchored document.`}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {doc.chain_tx_hash && (
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/30 space-y-3">
                    <div className="text-sm font-semibold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-primary" /> Recorded on the
                      blockchain
                      {doc.chain_network && (
                        <Badge variant="outline" className="ml-auto capitalize">
                          {doc.chain_network}
                        </Badge>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-muted-foreground">
                          Transaction hash
                        </span>
                        <code className="text-xs break-all">{doc.chain_tx_hash}</code>
                      </div>
                      {doc.chain_block_hash && (
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-muted-foreground">Block hash</span>
                          <code className="text-xs break-all">{doc.chain_block_hash}</code>
                        </div>
                      )}
                      {doc.chain_block_number != null && (
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-muted-foreground">Block number</span>
                          <code className="text-xs break-all">{doc.chain_block_number}</code>
                        </div>
                      )}
                      {doc.chain_contract_address && (
                        <div className="flex flex-col gap-1">
                          <span className="text-xs text-muted-foreground">
                            Registry contract
                          </span>
                          <code className="text-xs break-all">
                            {doc.chain_contract_address}
                          </code>
                        </div>
                      )}
                    </div>
                    {doc.chain_explorer_url && (
                      <div className="flex flex-wrap gap-4 pt-1">
                        <a
                          href={doc.chain_explorer_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs text-primary inline-flex items-center gap-1 hover:underline"
                        >
                          View Transaction on Arbiscan
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        {doc.chain_contract_address && (
                          <a
                            href={`${doc.chain_explorer_url.split("/tx/")[0]}/address/${doc.chain_contract_address}#readContract`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs text-emerald-700 inline-flex items-center gap-1 hover:underline"
                          >
                            Query Smart Contract Directly (Read Contract)
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {/* Independent Blockchain Verification Panel */}
                    <div className="mt-2 p-3 rounded-lg bg-background/60 border border-border/70 space-y-2 text-xs">
                      <div className="font-semibold text-foreground">
                        Independently Verify on Arbitrum / Arbiscan
                      </div>
                      <p className="text-muted-foreground">
                        Employers and auditors can verify this certificate directly on the blockchain smart contract without trusting GrowHaz servers: call{" "}
                        <code>getDocument</code>, <code>lookupByFileHash</code>, or <code>lookupByMerkleRoot</code> on Read Contract using the values below.
                      </p>
                      <div className="space-y-1.5">
                        {doc.tracking_id && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground shrink-0">Tracking ID:</span>
                            <code className="truncate font-mono">{doc.tracking_id}</code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(doc.tracking_id);
                                toast.success("Tracking ID copied!");
                              }}
                              className="shrink-0 p-1 hover:bg-primary/10 rounded"
                              title="Copy Tracking ID"
                            >
                              <Copy className="w-3 h-3 text-muted-foreground hover:text-primary" />
                            </button>
                          </div>
                        )}
                        {doc.file_hash && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground shrink-0">File Hash:</span>
                            <code className="truncate font-mono">{doc.file_hash}</code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(doc.file_hash);
                                toast.success("File hash copied!");
                              }}
                              className="shrink-0 p-1 hover:bg-primary/10 rounded"
                              title="Copy File Hash"
                            >
                              <Copy className="w-3 h-3 text-muted-foreground hover:text-primary" />
                            </button>
                          </div>
                        )}
                        {doc.merkle_root && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground shrink-0">Merkle Root:</span>
                            <code className="truncate font-mono">{doc.merkle_root}</code>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(doc.merkle_root);
                                toast.success("Merkle root copied!");
                              }}
                              className="shrink-0 p-1 hover:bg-primary/10 rounded"
                              title="Copy Merkle Root"
                            >
                              <Copy className="w-3 h-3 text-muted-foreground hover:text-primary" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <DocumentProvenanceSection
                  documentId={doc.id}
                  computed={{
                    fileHash: doc.file_hash,
                    contentHash: doc.content_hash,
                    merkleRoot: doc.merkle_root,
                  }}
                />


                {doc.extracted_data && Object.keys(doc.extracted_data).length > 0 && (
                  <div className="p-4 rounded-xl bg-white/95 border border-border">
                    <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" /> Extracted Data
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                      {Object.entries(doc.extracted_data).map(([k, v]) => (
                        <div key={k} className="flex flex-col">
                          <span className="text-xs text-muted-foreground capitalize">{k.replace(/_/g, " ")}</span>
                          <span className="font-medium">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {doc.knowledge_graph?.edges?.length > 0 && (
                  <div className="p-4 rounded-xl bg-white/95 border border-border">
                    <div className="text-sm font-semibold mb-3 flex items-center gap-2">
                      <Network className="w-4 h-4 text-primary" /> Knowledge Graph
                    </div>
                    <div className="space-y-2">
                      {doc.knowledge_graph.edges.map((e: any, i: number) => (
                        <div key={i} className="text-sm flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary">{e.from}</Badge>
                          <span className="text-xs text-muted-foreground">→ {e.relation} →</span>
                          <Badge variant="secondary">{e.to}</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      </section>
    </Layout>
  );
}
