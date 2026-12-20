import { Link } from "react-router-dom";
import { Shield, FileCheck2, Bot, Code2, ArrowRight, CheckCircle2 } from "lucide-react";

const pillars = [
  {
    icon: Shield,
    title: "Cybersecurity Infrastructure",
    href: "/security-tools",
    cta: "Explore Scanner",
    outcomes: [
      "AlphaG5 website security scanner",
      "Vulnerability assessment & OWASP mapping",
      "CVSS v3.1 evidence-backed reports",
      "Automated security testing pipelines",
    ],
  },
  {
    icon: FileCheck2,
    title: "Trust & Verification Infrastructure",
    href: "/blockchain",
    cta: "Verify Documents",
    outcomes: [
      "Blockchain document verification (Arbitrum)",
      "Dual SHA-256 & Merkle chunk integrity",
      "QR public certificate verification",
      "Lifecycle tracking & agreement clarity",
    ],
  },
  {
    icon: Bot,
    title: "AI & Automation Infrastructure",
    href: "/automation",
    cta: "Explore Automation",
    outcomes: [
      "WhatsApp & Instagram AI agents",
      "DNA long-term customer memory",
      "Sub-2s low-latency human-like replies",
      "Personalized recommendations & CRM sync",
    ],
  },
  {
    icon: Code2,
    title: "Digital Product & Growth",
    href: "/development",
    secondaryHref: "/seo",
    secondaryLabel: "SEO",
    cta: "Build With Us",
    outcomes: [
      "Custom secure business applications",
      "Website-to-Android APK converter",
      "Digital product & API infrastructure",
      "Technical SEO proven to rank #1 on Google",
    ],
  },
];

export function ServicesOverview() {
  return (
    <section className="section-container">
      <div className="text-center mb-14">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            Security · Trust · Verification · Automation
          </span>
        </div>
        <h2 className="section-title mb-4">
          Four Core <span className="gradient-text">Infrastructure Pillars</span>
        </h2>
        <p className="section-subtitle mx-auto">
          We integrate security, cryptographic trust, intelligent automation, and high-ranking web
          systems into the infrastructure businesses rely on every day.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {pillars.map((pillar, index) => (
          <div
            key={pillar.title}
            className="tech-corner-card group flex flex-col p-6 rounded-xl hover:border-[#134371]/35 hover:-translate-y-1 hover:shadow-md transition-all duration-300 animate-fade-in"
            style={{ animationDelay: `${index * 0.08}s` }}
          >
            <div className="w-12 h-12 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex items-center justify-center mb-4 group-hover:bg-[#134371] transition-colors">
              <pillar.icon className="w-6 h-6 text-[#134371] group-hover:text-white transition-colors" />
            </div>
            <h3 className="text-base font-extrabold text-[#134371] mb-3 leading-snug">
              {pillar.title}
            </h3>
            <ul className="space-y-2 mb-5 flex-1">
              {pillar.outcomes.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2 text-xs sm:text-sm text-[#2B4563] leading-snug"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#DB0D75] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#134371]/10">
              <Link
                to={pillar.href}
                className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#DB0D75] hover:text-[#B80A62] transition-colors"
              >
                {pillar.cta}
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </Link>
              {"secondaryHref" in pillar && pillar.secondaryHref && (
                <Link
                  to={pillar.secondaryHref}
                  className="text-xs font-semibold uppercase tracking-wider text-[#134371] hover:text-[#DB0D75] transition-colors"
                >
                  {pillar.secondaryLabel} →
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
