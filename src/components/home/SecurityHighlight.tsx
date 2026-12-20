import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Shield,
  FileCheck2,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Lock,
  ArrowRight,
  Clock,
  Cpu,
  QrCode,
  Brain,
  Hash,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type ShowcaseTab = "security" | "blockchain" | "ai";

const TABS: { id: ShowcaseTab; label: string; icon: React.ElementType }[] = [
  { id: "security", label: "AlphaG5 Security Scanner", icon: Shield },
  { id: "blockchain", label: "Blockchain Trust Registry", icon: FileCheck2 },
  { id: "ai", label: "DNA Memory AI Agent", icon: MessageSquare },
];

const SECURITY_FEATURES = [
  "SQL Injection Testing",
  "XSS Detection",
  "Security Headers Check",
  "Auth Flow Analysis",
  "IDOR & CORS Audit",
  "CVSS v3.1 Report",
];

const BLOCKCHAIN_FEATURES = [
  "Dual SHA-256 Hash",
  "Merkle Chunk Proof",
  "ML-DSA Signature",
  "Arbitrum One Anchor",
  "QR Public Proof",
  "Agreement Clarity",
];

const AI_FEATURES = [
  "Remembers Every Customer",
  "Human-Like Replies",
  "<2s Reduced Latency",
  "Custom Recommendations",
  "WhatsApp & Instagram",
  "CRM & ERP Sync",
];

export function SecurityHighlight() {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("security");

  return (
    <section className="section-container">
      {/* Section Header & Interactive Platform Switcher */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            Live Product Showcase
          </span>
        </div>
        <h2 className="section-title mb-3">
          Built In-House. <span className="gradient-text">Running in Production.</span>
        </h2>
        <p className="section-subtitle mx-auto mb-8">
          Inspect the live infrastructure powering GrowHaz — proving we engineer real systems, not
          just slide decks.
        </p>

        <div className="inline-flex flex-wrap items-center justify-center gap-2 p-1.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer",
                  isActive
                    ? "bg-[#134371] text-white shadow-sm"
                    : "text-[#2B4563] hover:text-[#134371] hover:bg-[#F4F7FA]"
                )}
              >
                <Icon className={cn("w-4 h-4", isActive ? "text-[#DB0D75]" : "text-[#134371]")} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: AlphaG5 Security Scanner */}
      {activeTab === "security" && (
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center animate-fade-in">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#134371] mb-4">
              Smart Website <span className="text-[#DB0D75]">Security Testing</span>
            </h3>
            <p className="text-base sm:text-lg text-[#2B4563] mb-7 leading-relaxed">
              Run evidence-driven automated vulnerability scans against live endpoints to catch
              injection flaws, misconfigurations, and missing protections before attackers do.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {SECURITY_FEATURES.map((label) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#DB0D75] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#134371]">{label}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link to="/security-tools">
                <Button variant="hero" size="lg" className="group w-full sm:w-auto">
                  Run Security Test
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/contact">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Request Advanced Audit
                </Button>
              </Link>
            </div>
          </div>

          <div className="tech-corner-card relative p-6 sm:p-8 rounded-2xl">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#134371]/15">
              <div className="w-3 h-3 rounded-full bg-[#DB0D75]" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-600" />
              <span className="text-xs sm:text-sm text-[#546E8A] ml-2 font-mono font-medium">
                security-scanner.growhaz
              </span>
            </div>
            <div className="space-y-3.5 font-mono text-xs sm:text-sm">
              <div className="flex items-center gap-2 text-[#546E8A]">
                <span className="text-[#DB0D75] font-bold">$</span>
                <span>Scanning target endpoints...</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Security headers: OK</span>
              </div>
              <div className="flex items-center gap-2 text-amber-700 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>X-Frame-Options: Missing</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>SQL Injection: Protected</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <Lock className="w-4 h-4 shrink-0" />
                <span>HTTPS / TLS: Enabled</span>
              </div>
              <div className="mt-5 p-4 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex items-center justify-between">
                <div>
                  <div className="text-[#546E8A] text-[10px] uppercase tracking-wider font-semibold mb-1">
                    Risk Level
                  </div>
                  <div className="text-xl font-extrabold text-amber-700">MEDIUM</div>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#134371] text-white">
                  OWASP Mapped
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Blockchain Trust Registry */}
      {activeTab === "blockchain" && (
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center animate-fade-in">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#134371] mb-4">
              Tamper-Proof <span className="text-[#DB0D75]">Document Verification</span>
            </h3>
            <p className="text-base sm:text-lg text-[#2B4563] mb-7 leading-relaxed">
              Prove authenticity and eliminate ambiguity between service agreements, certificates,
              and institutional records using Arbitrum One anchoring and independent QR checks.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {BLOCKCHAIN_FEATURES.map((label) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#DB0D75] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#134371]">{label}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link to="/blockchain">
                <Button variant="hero" size="lg" className="group w-full sm:w-auto">
                  Verify a Document
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/blockchain-enterprise">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  Enterprise API Layer
                </Button>
              </Link>
            </div>
          </div>

          <div className="tech-corner-card relative p-6 sm:p-8 rounded-2xl">
            <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-[#134371]/15">
              <div className="flex items-center gap-2.5">
                <Hash className="w-4 h-4 text-[#DB0D75]" />
                <span className="text-xs sm:text-sm text-[#546E8A] font-mono font-medium">
                  trust-registry.arbitrum
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                ACTIVE ON-CHAIN
              </span>
            </div>
            <div className="space-y-3.5 font-mono text-xs">
              <div className="p-3 rounded-lg bg-[#F4F7FA] border border-[#134371]/15">
                <div className="text-[10px] uppercase tracking-wider text-[#546E8A] font-semibold mb-1">
                  Document Hash (SHA-256)
                </div>
                <div className="text-[#134371] font-bold break-all">
                  0x8f4e...c91a · Merkle Root Verified
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#F4F7FA] border border-[#134371]/15">
                  <div className="text-[10px] uppercase tracking-wider text-[#546E8A] font-semibold mb-1">
                    Issuer Status
                  </div>
                  <div className="text-[#134371] font-bold">Authorized Org</div>
                </div>
                <div className="p-3 rounded-lg bg-[#F4F7FA] border border-[#134371]/15">
                  <div className="text-[10px] uppercase tracking-wider text-[#546E8A] font-semibold mb-1">
                    Network
                  </div>
                  <div className="text-[#134371] font-bold">Arbitrum One</div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-[#134371]/15 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[#DB0D75] font-bold mb-1">
                    Lifecycle Trail
                  </div>
                  <div className="text-[#2B4563] font-sans font-semibold text-xs">
                    Submitted → Approved → Anchored → Public Proof
                  </div>
                </div>
                <QrCode className="w-7 h-7 text-[#134371] shrink-0" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Human-Like DNA Memory AI Agent */}
      {activeTab === "ai" && (
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center animate-fade-in">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#134371] mb-4">
              WhatsApp AI With <span className="text-[#DB0D75]">Long-Term Memory</span>
            </h3>
            <p className="text-base sm:text-lg text-[#2B4563] mb-7 leading-relaxed">
              Unlike basic scripts that forget returning visitors, our DNA-memory chatbot remembers
              customer context, speaks naturally like a human, reduces response latency below 2
              seconds, and delivers tailored recommendations.
            </p>
            <div className="grid grid-cols-2 gap-3 mb-8">
              {AI_FEATURES.map((label) => (
                <div
                  key={label}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#DB0D75] shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-[#134371]">{label}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link to="/automation/whatsapp">
                <Button variant="hero" size="lg" className="group w-full sm:w-auto">
                  Explore WhatsApp AI
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/automation">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  View All AI Tools
                </Button>
              </Link>
            </div>
          </div>

          <div className="tech-corner-card relative p-6 sm:p-8 rounded-2xl">
            <div className="flex items-center justify-between gap-3 mb-5 pb-4 border-b border-[#134371]/15">
              <div className="flex items-center gap-2.5">
                <Brain className="w-4 h-4 text-[#DB0D75]" />
                <span className="text-xs sm:text-sm text-[#546E8A] font-mono font-medium">
                  dna-memory-agent.growhaz
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#134371] text-white">
                <Clock className="w-3 h-3 text-[#DB0D75]" />
                1.4s reply
              </span>
            </div>

            <div className="space-y-3 text-xs sm:text-sm">
              <div className="p-3 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 max-w-[85%]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#546E8A] block mb-1">
                  Returning Customer
                </span>
                <p className="text-[#2B4563]">
                  Hi, can we book the same setup we discussed last month and add security testing?
                </p>
              </div>

              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#DB0D75]/10 border border-[#DB0D75]/25 text-[11px] font-semibold text-[#134371]">
                <Cpu className="w-3.5 h-3.5 text-[#DB0D75] shrink-0" />
                <span>
                  DNA Memory Recalled: Prior service preference · Preferred budget · Last follow-up
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#134371] text-white max-w-[92%] ml-auto">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFD6EA] block mb-1">
                  GrowHaz AI Agent
                </span>
                <p className="leading-relaxed">
                  Welcome back. Based on your last inquiry, I have prepared your custom automation
                  bundle plus AlphaG5 security scanning. Would you like the updated timeline right
                  here on WhatsApp?
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
