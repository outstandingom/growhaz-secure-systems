import {
  Droplets,
  Utensils,
  HeartHandshake,
  Search,
  ShieldCheck,
  Layers,
  Cpu,
  Lock,
} from "lucide-react";

const achievements = [
  {
    icon: Droplets,
    title: "Khandelwal Borewells",
    subtitle: "#1 Google Organic · Bhopal",
  },
  {
    icon: Utensils,
    title: "Jaiswal Family Restaurant",
    subtitle: "#1 Direct Site · Neelbad",
  },
  {
    icon: HeartHandshake,
    title: "Prayas Samaj Sevi Sanstha",
    subtitle: "Indore NGO · Ground Impact",
  },
  {
    icon: Search,
    title: "GrowHaz AI",
    subtitle: "#1 Google Above AI Overview",
  },
];

const standards = [
  { icon: ShieldCheck, label: "OWASP Top 10 & CVSS v3.1" },
  { icon: Layers, label: "Arbitrum One L2 + QR API" },
  { icon: Cpu, label: "DNA Long-Term Memory AI" },
  { icon: Lock, label: "ERP · CRM · Zero-Disruption Integration" },
];

export function TrustProofBar() {
  return (
    <section className="relative z-10 border-y border-[#134371]/15 bg-[#F4F7FA]/85 backdrop-blur-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Verified Client & Ranking Achievements */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {achievements.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-white border border-[#134371]/15 shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#DB0D75]/40"
            >
              <div className="w-9 h-9 shrink-0 rounded-lg bg-[#134371] flex items-center justify-center">
                <item.icon className="w-4 h-4 text-[#DB0D75]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#134371] leading-snug truncate">
                  {item.title}
                </div>
                <div className="text-[11px] font-semibold text-[#546E8A] truncate">
                  {item.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Technical Standards & Integration Strip */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 pt-4 mt-4 border-t border-[#134371]/10">
          {standards.map((item) => (
            <div
              key={item.label}
              className="inline-flex items-center gap-2 text-xs font-bold text-[#134371]"
            >
              <item.icon className="w-3.5 h-3.5 text-[#DB0D75] shrink-0" />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
