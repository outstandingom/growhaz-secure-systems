import { ShieldCheck, Layers, Cpu, Lock } from "lucide-react";

const standards = [
  {
    icon: ShieldCheck,
    title: "OWASP Top 10 & CVSS v3.1",
    subtitle: "Automated AlphaG5 Security",
  },
  {
    icon: Layers,
    title: "Arbitrum One L2 + QR API",
    subtitle: "Tamper-Proof Trust Registry",
  },
  {
    icon: Cpu,
    title: "WhatsApp & Instagram AI",
    subtitle: "DNA Long-Term Memory Engine",
  },
  {
    icon: Lock,
    title: "ERP · CRM · Existing Web",
    subtitle: "Zero-Disruption Integration",
  },
];

export function TrustProofBar() {
  return (
    <section className="relative z-10 border-y border-[#134371]/15 bg-[#F4F7FA]/85 backdrop-blur-sm">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {standards.map((item) => (
            <div
              key={item.title}
              className="flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white border border-[#134371]/15 shadow-sm"
            >
              <div className="w-9 h-9 shrink-0 rounded-lg bg-[#134371] flex items-center justify-center">
                <item.icon className="w-4 h-4 text-[#DB0D75]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-bold text-[#134371] leading-snug truncate">
                  {item.title}
                </div>
                <div className="text-[11px] font-medium text-[#546E8A] truncate">
                  {item.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
