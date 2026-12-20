import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Code2,
  Database,
  FileCheck2,
  GitBranch,
  Layers,
  QrCode,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { useOrgAccess } from "@/hooks/useOrgAccess";

const enterprisePlans = [
  {
    name: "Company Blockchain Registration",
    price: "₹999",
    taxNote: "+ GST (one-time)",
    description:
      "Register your company or institute identity & legal certificate on Arbitrum One and receive your production API key.",
    features: [
      "Company & legal certificate anchored on Arbitrum One",
      "Dedicated Organization Dashboard & API Keys",
      "Arbitrum One block proof & public issuer profile",
      "Bulk issuance ready (100 – 2,000 certificates per batch)",
    ],
  },
  {
    name: "Hash Verification + Basic Process",
    price: "₹99",
    taxNote: "+ GST / document",
    description:
      "Keep original files on your own servers while anchoring cryptographic hashes, unique IDs, QR codes, and issuer/completer timestamps.",
    features: [
      "SHA-256 + Merkle root anchored on Arbitrum One (QuickNode)",
      "Auto-generated QR code + unique verification number",
      "Issued By, Completed By & timestamp trail",
      "Original file hash cross-checked directly on GrowHaz",
    ],
    popular: true,
  },
  {
    name: "On-Chain Storage + Full Process",
    price: "₹299",
    taxNote: "+ GST / doc or process",
    description:
      "Permanent ArDrive / Arweave document storage plus end-to-end lifecycle tracking for compliance, supply chain, and credentials.",
    features: [
      "Permanent document stored on ArDrive / Arweave",
      "Arbitrum One block number, block hash & tx proof",
      "Full lifecycle: Issued, Approved, Completed, Bought, Delivered",
      "Independent browser hash cross-check & Arbiscan verification",
    ],
  },
];

export default function EnterpriseBlockchain() {
  const { hasOrgAccess } = useOrgAccess();

  return (
    <Layout>
      <Seo
        title="Enterprise Blockchain Layer & API — GrowHaz"
        description="Integrate Arbitrum One blockchain verification, ArDrive permanent document storage, QR codes, and bulk certificate issuance into your existing software via GrowHaz API."
        path="/blockchain-enterprise"
      />

      <section className="section-container">
        <div className="max-w-2xl lg:max-w-[48%] mx-auto lg:mx-0 text-center lg:text-left space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20">
            <Layers className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">
              Enterprise Blockchain Layer • Arbitrum One + QuickNode + ArDrive
            </span>
          </div>

          <h1 className="section-title">
            Add a <span className="gradient-text">Blockchain Trust Layer</span> to Your Existing System
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto lg:mx-0">
            Plug our production Arbitrum One relayer &amp; ArDrive API directly into your college ERP,
            LMS, HRMS, or company backend. Issue 100 to 2,000 verifiable certificates in one batch
            with unique IDs, QR codes, and full process timelines — zero crypto wallets required.
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
            {hasOrgAccess ? (
              <Button asChild variant="hero" size="lg">
                <Link to="/org-dashboard">
                  <Building2 className="w-4 h-4 mr-2" />
                  Open Organization Dashboard
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            ) : (
              <Button asChild variant="hero" size="lg">
                <Link to="/contact">
                  Request Organization Access (₹999 + GST)
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Link>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link to="/pricing">View Full Pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="section-container pt-0">
        <div className="max-w-5xl mx-auto grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Terminal,
              title: "Single API Key Integration",
              desc: "Drop our REST API key into your existing backend to issue, track & verify records.",
            },
            {
              icon: QrCode,
              title: "Bulk 2,000 Certs + QR",
              desc: "Generate 100–2,000 certificates per batch with unique numbers & PNG/SVG QR endpoints.",
            },
            {
              icon: Database,
              title: "ArDrive + Arbitrum Proof",
              desc: "Show exact Arbitrum One block details and optionally store files permanently on ArDrive.",
            },
            {
              icon: GitBranch,
              title: "End-to-End Process Trail",
              desc: "Track Issued, Approved, Completed, Bought, Delivered & Verified actors with timestamps.",
            },
          ].map((item) => (
            <Card key={item.title} className="p-5 space-y-2">
              <item.icon className="w-6 h-6 text-primary" />
              <h3 className="font-semibold text-sm">{item.title}</h3>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="section-container bg-white/95">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-bold mb-2">
              Transparent <span className="gradient-text">Enterprise Pricing</span>
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose hash-only anchoring when keeping originals on your server, or ArDrive storage + full process tracking.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {enterprisePlans.map((plan) => (
              <Card
                key={plan.name}
                className={`relative p-6 flex flex-col justify-between ${
                  plan.popular ? "border-primary bg-gradient-to-b from-primary/10 to-card" : ""
                }`}
              >
                {plan.popular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">Most Popular</Badge>
                )}
                <div>
                  <h3 className="text-lg font-bold mb-2">{plan.name}</h3>
                  <div className="mb-3">
                    <span className="text-3xl font-bold">{plan.price}</span>
                    <span className="text-xs text-muted-foreground ml-1.5">{plan.taxNote}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-5">{plan.description}</p>
                  <ul className="space-y-2.5 mb-6">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button asChild variant={plan.popular ? "hero" : "outline"} className="w-full">
                  <Link to={hasOrgAccess ? "/org-dashboard" : "/contact"}>
                    {hasOrgAccess ? "Go to Dashboard" : "Get Started"}
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Integration Sample */}
      <section className="section-container">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="flex items-center gap-2">
            <Code2 className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Quick Partner API Example</h2>
          </div>
          <pre className="text-xs overflow-x-auto p-4 rounded-xl bg-[#F4F7FA] text-emerald-700 border border-border">
{`POST /api/v1/certificates/issue
Headers: X-API-Key: gh_org_YOUR_API_KEY
Body:
{
  "documentName": "B.Tech Degree Certificate",
  "recipientName": "Riya Sharma",
  "issuedBy": "Exam Controller",
  "completedBy": "Registrar Office",
  "storageTier": "onchain_storage"   // "hash_only" (₹99+GST) or "onchain_storage" (₹299+GST)
}`}
          </pre>
          <div className="flex flex-wrap gap-3 pt-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/blockchain">
                <ShieldCheck className="w-4 h-4 mr-1.5" /> Normal User Verification
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/verify/demo">
                <FileCheck2 className="w-4 h-4 mr-1.5" /> Public Verification Portal
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
