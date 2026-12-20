import {
  Droplets,
  Utensils,
  HeartHandshake,
  Search,
  ShieldCheck,
  Lock,
  Cpu,
  Layers,
} from "lucide-react";

const provenDeployments = [
  {
    icon: Droplets,
    name: "Khandelwal Borewells",
    proof: "#1 Organic Site · Neelbad, Bhopal",
  },
  {
    icon: Utensils,
    name: "Jaiswal Family Restaurant",
    proof: "#1 Direct Site · Neelbad",
  },
  {
    icon: HeartHandshake,
    name: "Prayas Samaj Sevi Sanstha",
    proof: "Indore NGO · Ground Impact",
  },
  {
    icon: Search,
    name: "GrowHaz AI Betul",
    proof: "#1 Google Rank Above AI Overview",
  },
];

const credentials = [
  { icon: ShieldCheck, label: "OWASP Top 10 & CVSS v3.1" },
  { icon: Layers, label: "Arbitrum One L2 Anchoring" },
  { icon: Lock, label: "NDA & Zero-Trust Privacy" },
  { icon: Cpu, label: "DNA Long-Term Memory AI" },
];

export function TrustProofBar() {
  return (
    <section className="relative z-10 border-y border-[#134371]/15 bg-[#F4F7FA]/85 backdrop-blur-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="text-center mb-6">
          <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#546E8A]">
            Proven Across Live Businesses, Institutions &amp; Google Search
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {provenDeployments.map((item) => (
            <div
              key={item.name}
              className="flex items-center gap-3.5 px-4 py-3.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm"
            >
              <div className="w-10 h-10 shrink-0 rounded-lg bg-[#134371]/8 border border-[#134371]/15 flex items-center justify-center">
                <item.icon className="w-5 h-5 text-[#134371]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#134371] truncate">{item.name}</div>
                <div className="text-[11px] font-semibold text-[#DB0D75] truncate">{item.proof}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-5 border-t border-[#134371]/10">
          {credentials.map((cred) => (
            <div
              key={cred.label}
              className="inline-flex items-center gap-2 text-xs font-semibold text-[#2B4563]"
            >
              <cred.icon className="w-4 h-4 text-[#DB0D75]" />
              <span>{cred.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
