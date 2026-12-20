import { Link } from "react-router-dom";
import { Shield, Zap, ArrowRight, FileCheck2 } from "lucide-react";

const services = [
  {
    icon: Shield,
    title: "Security Tools",
    description: "Real, usable website security testing tools to identify vulnerabilities before attackers do.",
    href: "/security-tools",
  },
  {
    icon: FileCheck2,
    title: "Blockchain Verification",
    description: "AI + blockchain document authentication with knowledge-graph reasoning.",
    href: "/blockchain",
  },
  {
    icon: Zap,
    title: "Automation Tools",
    description: "Automation tools for repetitive startup tasks like posting, data processing, and workflows.",
    href: "/automation",
  },
];

export function ServicesOverview() {
  return (
    <section className="section-container">
      <div className="text-center mb-16">
        <h2 className="section-title mb-4">
          Everything You Need to <span className="gradient-text">Grow Securely</span>
        </h2>
        <p className="section-subtitle mx-auto">
          From security testing to marketing, we provide end-to-end solutions for startups and businesses.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
        {services.map((service, index) => (
          <Link
            key={service.title}
            to={service.href}
            className="tech-corner-card group flex flex-col items-center gap-3 p-6 rounded-xl hover:border-[#134371]/35 hover:-translate-y-1 hover:shadow-md transition-all duration-300 animate-fade-in"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <div className="w-12 h-12 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex items-center justify-center group-hover:bg-[#134371] transition-colors">
              <service.icon className="w-6 h-6 text-[#134371] group-hover:text-white transition-colors" />
            </div>
            <span className="text-base font-bold text-[#134371] text-center">{service.title}</span>
            <p className="text-sm text-[#2B4563] text-center leading-relaxed">{service.description}</p>
            <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-[#DB0D75] mt-1">
              Explore <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
