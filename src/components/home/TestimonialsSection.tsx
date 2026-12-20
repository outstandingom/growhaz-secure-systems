import { Quote, CheckCircle2, ExternalLink, Droplets, Utensils, HeartHandshake } from "lucide-react";

const highlights = [
  {
    icon: Droplets,
    org: "Khandelwal Borewells",
    location: "Neelbad, Bhopal",
    outcome: "#1 Independent Website on Google",
    summary:
      "Built a clean, fast digital identity tailored for local service search — now appearing at the top of Google results for borewell services in Neelbad, Bhopal and bringing consistent direct customer calls.",
    href: "https://khandelwalborewells.in/",
  },
  {
    icon: Utensils,
    org: "Jaiswal Family Restaurant",
    location: "Neelbad, Bhopal",
    outcome: "#1 Direct Restaurant Site on Google",
    summary:
      "Delivered a mobile-first web presence with technical local SEO that stands out cleanly alongside major listing platforms for family dining searches in Neelbad.",
    href: "https://jaiswalrestaurant.com/",
  },
  {
    icon: HeartHandshake,
    org: "Prayas Samaj Sevi Sanstha",
    location: "Indore, Madhya Pradesh",
    outcome: "Trusted Ground-Impact Showcase",
    summary:
      "Engineered a transparent digital platform spotlighting real on-ground community initiatives in Indore so supporters, partners, and donors can verify every program with clarity.",
    href: "https://prayassamajsevisanstha.org/",
  },
];

export function TestimonialsSection() {
  return (
    <section className="section-container bg-[#F4F7FA]/80 border-y border-[#134371]/10">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            Verified Impact
          </span>
        </div>
        <h2 className="section-title mb-4">
          Trusted by Builders,{" "}
          <span className="gradient-text">Local Leaders &amp; Institutions</span>
        </h2>
        <p className="section-subtitle mx-auto">
          No anonymous quotes — every highlight below points directly to a live deployment you can
          inspect yourself.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {highlights.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={item.org}
              className="tech-corner-card p-6 rounded-xl flex flex-col animate-fade-in"
              style={{ animationDelay: `${idx * 0.08}s` }}
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#134371]/8 border border-[#134371]/15 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#134371]" />
                </div>
                <Quote className="w-6 h-6 text-[#DB0D75]/60" />
              </div>

              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#DB0D75] mb-3">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{item.outcome}</span>
              </div>

              <p className="text-sm text-[#2B4563] leading-relaxed flex-1 mb-5">
                {item.summary}
              </p>

              <div className="pt-4 border-t border-[#134371]/10 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-extrabold text-[#134371]">{item.org}</div>
                  <div className="text-xs text-[#546E8A]">{item.location}</div>
                </div>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#134371] hover:text-[#DB0D75] transition-colors shrink-0"
                  aria-label={`Visit ${item.org}`}
                >
                  Live
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
