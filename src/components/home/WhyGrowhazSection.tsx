import { Layers, TrendingUp, ShieldCheck, Lock, ArrowRight } from "lucide-react";

const edges = [
  {
    icon: Layers,
    title: "Integrated Into Your Existing Systems",
    description:
      "We plug security, AI, and verification directly into your current ERP, CRM, WhatsApp, and website — not another disconnected tool to manage.",
  },
  {
    icon: TrendingUp,
    title: "Outcome & Impact Driven",
    description:
      "Every build is engineered for measurable results: Google Page-1 rankings, faster customer replies, and zero ambiguity in service agreements.",
  },
  {
    icon: ShieldCheck,
    title: "Cryptographic Trust & Agreement Clarity",
    description:
      "Tamper-proof on-chain verification proves authenticity between businesses, clients, and institutions so every agreement stands verifiable.",
  },
  {
    icon: Lock,
    title: "NDA, Data Privacy & Post-Launch Support",
    description:
      "Zero-trust architecture, strict confidentiality, transparent delivery milestones, and ongoing post-launch reliability support.",
  },
];

const ecosystemSteps = [
  "1. Digital Presence",
  "2. Security Hardening",
  "3. AI Customer Automation",
  "4. On-Chain Verification",
  "5. Workflow Scale",
];

export function WhyGrowhazSection() {
  return (
    <section className="section-container">
      <div className="text-center mb-14">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            The GrowHaz Edge
          </span>
        </div>
        <h2 className="section-title mb-4">
          Not Just Software.{" "}
          <span className="gradient-text">Infrastructure Businesses Rely On.</span>
        </h2>
        <p className="section-subtitle mx-auto">
          Built to reduce risk for founders, CTOs, and procurement teams — combining creative
          problem solving with security-first execution.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
        {edges.map((edge, idx) => {
          const Icon = edge.icon;
          return (
            <div
              key={edge.title}
              className="tech-corner-card p-6 rounded-xl flex flex-col gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all animate-fade-in"
              style={{ animationDelay: `${idx * 0.08}s` }}
            >
              <div className="w-11 h-11 rounded-xl bg-[#134371] flex items-center justify-center shadow-sm">
                <Icon className="w-5 h-5 text-[#DB0D75]" />
              </div>
              <h3 className="text-base font-extrabold text-[#134371] leading-snug">
                {edge.title}
              </h3>
              <p className="text-sm text-[#2B4563] leading-relaxed">{edge.description}</p>
            </div>
          );
        })}
      </div>

      {/* Unified Startup Ecosystem Bar */}
      <div className="tech-corner-card p-6 sm:p-8 rounded-2xl bg-[#F4F7FA]">
        <div className="text-center mb-5">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#DB0D75]">
            One Unified Startup Ecosystem
          </span>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#134371] mt-1">
            Everything Your Business Needs Under One Trusted Layer
          </h3>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-5">
          {ecosystemSteps.map((step, i) => (
            <div key={step} className="inline-flex items-center gap-2 sm:gap-3">
              <span className="px-3.5 py-2 rounded-lg bg-white border border-[#134371]/20 text-xs sm:text-sm font-bold text-[#134371] shadow-sm">
                {step}
              </span>
              {i < ecosystemSteps.length - 1 && (
                <ArrowRight className="w-4 h-4 text-[#DB0D75] hidden sm:inline" />
              )}
            </div>
          ))}
        </div>

        <p className="text-center text-xs sm:text-sm font-semibold text-[#546E8A]">
          Flexible Engagement:{" "}
          <span className="text-[#134371]">SaaS</span> ·{" "}
          <span className="text-[#134371]">Pay-Per-Use</span> ·{" "}
          <span className="text-[#134371]">Managed Security</span> ·{" "}
          <span className="text-[#134371]">Custom Infrastructure</span>
        </p>
      </div>
    </section>
  );
}
