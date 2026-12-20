import {
  Globe,
  MessageSquare,
  Building2,
  FileText,
  ArrowDown,
  Shield,
  FileCheck2,
  Bot,
  Code2,
  CheckCircle2,
} from "lucide-react";

const existingStack = [
  { icon: Globe, label: "Company Websites & APIs" },
  { icon: MessageSquare, label: "WhatsApp & Instagram Channels" },
  { icon: Building2, label: "College ERP / CRM / HRMS" },
  { icon: FileText, label: "Service Agreements & Certificates" },
];

const integratedLayers = [
  {
    icon: Shield,
    tag: "AlphaG5",
    title: "Cybersecurity Integration",
    description:
      "Connects to live websites and APIs to run continuous vulnerability scans, catch SQLi, XSS, IDOR, and header gaps, and output CVSS remediation reports.",
    outcome: "Breach-resistant production systems",
  },
  {
    icon: FileCheck2,
    tag: "Arbitrum One + QR",
    title: "Trust & Verification Integration",
    description:
      "Connects via REST API to your ERP, LMS, or agreement flow to anchor dual hashes, issue bulk QR certificates, and prove authenticity.",
    outcome: "Zero ambiguity in records & service agreements",
  },
  {
    icon: Bot,
    tag: "WhatsApp & CRM",
    title: "AI & DNA Memory Integration",
    description:
      "Connects to business messaging and customer data so the chatbot remembers every customer's history, replies like a human in under 2 seconds, and gives tailored recommendations.",
    outcome: "Higher lead conversion with zero manual lag",
  },
  {
    icon: Code2,
    tag: "Web · APK · SEO",
    title: "Digital Product & Growth Integration",
    description:
      "Upgrades existing web platforms, generates branded Android APKs, and wires technical local and national SEO.",
    outcome: "Page-1 Google visibility and unified customer reach",
  },
];

export function SystemIntegrationSection() {
  return (
    <section className="section-container bg-[#F4F7FA]/80 border-y border-[#134371]/10">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            System Integration Architecture
          </span>
        </div>
        <h2 className="section-title mb-4">
          How GrowHaz Plugs Into{" "}
          <span className="gradient-text">Your Existing Business</span>
        </h2>
        <p className="section-subtitle mx-auto">
          We don&apos;t drop another isolated tool onto your team — we integrate security,
          cryptographic trust, human-like AI, and growth directly into the software you already run.
        </p>
      </div>

      {/* Tier 1: Existing Stack */}
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#546E8A]">
            Your Existing Stack
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {existingStack.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-white border border-[#134371]/20 shadow-sm text-center"
            >
              <item.icon className="w-4 h-4 text-[#134371] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[#134371] leading-snug">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Tier 2: Connector Strip */}
        <div className="flex flex-col items-center justify-center my-5 gap-2">
          <div className="flex items-center gap-6 text-[#DB0D75]">
            <ArrowDown className="w-4 h-4" />
            <ArrowDown className="w-4 h-4 hidden sm:block" />
            <ArrowDown className="w-4 h-4 hidden lg:block" />
            <ArrowDown className="w-4 h-4 hidden lg:block" />
          </div>
          <span className="px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-[11px] font-bold uppercase tracking-wider text-white text-center">
            Plug-In APIs · Relayers · AI Memory · Automated Scanners
          </span>
          <div className="flex items-center gap-6 text-[#DB0D75]">
            <ArrowDown className="w-4 h-4" />
            <ArrowDown className="w-4 h-4 hidden sm:block" />
            <ArrowDown className="w-4 h-4 hidden lg:block" />
            <ArrowDown className="w-4 h-4 hidden lg:block" />
          </div>
        </div>

        {/* Tier 3: 4 Integrated GrowHaz Core Layers */}
        <div className="text-center mb-4">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#DB0D75]">
            Integrated GrowHaz Core Layers
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {integratedLayers.map((layer, index) => (
            <div
              key={layer.title}
              className="tech-corner-card p-6 rounded-xl flex flex-col gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all animate-fade-in"
              style={{ animationDelay: `${index * 0.08}s` }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-[#134371] flex items-center justify-center shrink-0">
                    <layer.icon className="w-5 h-5 text-[#DB0D75]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold text-[#134371] leading-snug">
                    {layer.title}
                  </h3>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F4F7FA] border border-[#134371]/15 text-[#134371] shrink-0">
                  {layer.tag}
                </span>
              </div>

              <p className="text-sm text-[#2B4563] leading-relaxed flex-1">
                {layer.description}
              </p>

              <div className="flex items-center gap-2 pt-3 border-t border-[#134371]/10">
                <CheckCircle2 className="w-4 h-4 text-[#DB0D75] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-[#134371]">
                  Outcome: <span className="font-semibold text-[#2B4563]">{layer.outcome}</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
