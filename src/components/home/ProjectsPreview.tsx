import { Link } from "react-router-dom";
import {
  ExternalLink,
  ArrowRight,
  Droplets,
  Utensils,
  HeartHandshake,
  MessageSquare,
  TrendingUp,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface CaseStudy {
  id: string;
  client: string;
  category: string;
  badge: string;
  icon: React.ElementType;
  problem: string;
  solution: string;
  result: string;
  href: string;
  ctaLabel: string;
  external?: boolean;
  googleSearchUrl?: string;
}

const caseStudies: CaseStudy[] = [
  {
    id: "khandelwal-borewells",
    client: "Khandelwal Borewells",
    category: "Digital Identity & Local SEO · Bhopal",
    badge: "Google #1 Organic",
    icon: Droplets,
    problem:
      "Needed a credible digital identity and direct organic leads in Bhopal and Neelbad without relying only on paid directories.",
    solution:
      "Fast custom business website with mobile-first UX and structured local technical SEO architecture.",
    result:
      "Ranked #1 independent website on Google for \"best borewell services in Neelbad, Bhopal\".",
    href: "https://khandelwalborewells.in/",
    ctaLabel: "Visit Live Site",
    external: true,
    googleSearchUrl: "https://www.google.com/search?q=best+borewell+services+in+neelbad",
  },
  {
    id: "jaiswal-restaurant",
    client: "Jaiswal Family Restaurant",
    category: "Storefront & Search Visibility · Neelbad",
    badge: "Google #1 Direct Site",
    icon: Utensils,
    problem:
      "Needed strong local search discovery and direct brand trust to stand out among aggregator listings in Neelbad.",
    solution:
      "Mobile-first restaurant storefront powered by local technical SEO, fast load times, and structured schema markup.",
    result:
      "Ranked #1 direct restaurant website on Google for \"best family restaurant in Neelbad\".",
    href: "https://jaiswalrestaurant.com/",
    ctaLabel: "Visit Live Site",
    external: true,
    googleSearchUrl: "https://www.google.com/search?q=best+family+restaurant+in+neelbad",
  },
  {
    id: "prayas-ngo",
    client: "Prayas Samaj Sevi Sanstha",
    category: "Non-Profit Ground Impact · Indore",
    badge: "Indore Premier NGO",
    icon: HeartHandshake,
    problem:
      "Needed an authentic digital home to showcase real on-ground community initiatives and strengthen public and donor trust.",
    solution:
      "Clean, transparent NGO web platform highlighting ground-level work, programs, and verified outreach efforts.",
    result:
      "Established a trusted online showcase for Indore's ground-work social impact initiatives.",
    href: "https://prayassamajsevisanstha.org/",
    ctaLabel: "Visit Live Site",
    external: true,
  },
  {
    id: "growhaz-ai-betul",
    client: "GrowHaz AI & DNA Memory Chatbot",
    category: "AI Automation & SEO Infrastructure",
    badge: "Google #1 Above AI Overview",
    icon: MessageSquare,
    problem:
      "Businesses lose qualified leads to slow response times and generic bots that forget returning customers.",
    solution:
      "Human-like WhatsApp AI agent with DNA long-term customer memory combined with regional technical SEO infrastructure.",
    result:
      "Sub-2s reply latency, personalized recommendations from customer history, and #1 Google ranking above AI Overview for \"best AI services in Betul\".",
    href: "/automation/whatsapp",
    ctaLabel: "Explore WhatsApp AI",
    external: false,
    googleSearchUrl: "https://www.google.com/search?q=best+ai+services+in+betul",
  },
];

export function ProjectsPreview() {
  return (
    <section className="section-container bg-[#F4F7FA]/80 border-y border-[#134371]/10">
      <div className="text-center mb-12">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-5">
          <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-white">
            Verified Case Studies
          </span>
        </div>
        <h2 className="section-title mb-4">
          Real Deployments. <span className="gradient-text">Measurable Results.</span>
        </h2>
        <p className="section-subtitle mx-auto">
          We measure every engagement by real-world business impact — Google Page-1 rankings,
          stronger public trust, and faster customer conversion.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
        {caseStudies.map((study, index) => {
          const Icon = study.icon;
          return (
            <div
              key={study.id}
              className="tech-corner-card flex flex-col p-6 sm:p-7 rounded-xl hover:border-[#134371]/35 hover:-translate-y-0.5 hover:shadow-md transition-all duration-300 animate-fade-in"
              style={{ animationDelay: `${index * 0.08}s` }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-[#134371]" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold text-[#134371] leading-tight">
                      {study.client}
                    </h3>
                    <span className="text-xs font-medium text-[#546E8A]">{study.category}</span>
                  </div>
                </div>
                {study.googleSearchUrl ? (
                  <a
                    href={study.googleSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#134371] text-white border border-[#DB0D75]/70 hover:bg-[#0D2F52] hover:border-[#DB0D75] transition-colors cursor-pointer"
                  >
                    <TrendingUp className="w-3 h-3 text-[#DB0D75]" />
                    {study.badge}
                    <ExternalLink className="w-3 h-3 text-white/80" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1 rounded-full bg-[#134371] text-white border border-[#DB0D75]/70">
                    <TrendingUp className="w-3 h-3 text-[#DB0D75]" />
                    {study.badge}
                  </span>
                )}
              </div>

              <div className="space-y-3 text-sm flex-1 mb-5">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#546E8A] block mb-0.5">
                    Problem
                  </span>
                  <p className="text-[#2B4563] leading-relaxed">{study.problem}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#546E8A] block mb-0.5">
                    What We Built
                  </span>
                  <p className="text-[#2B4563] leading-relaxed">{study.solution}</p>
                </div>
                <div className="p-3.5 rounded-lg bg-[#F4F7FA] border border-[#134371]/15">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#DB0D75] block mb-0.5">
                    Measurable Result
                  </span>
                  <p className="text-[#134371] font-semibold leading-snug">{study.result}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#134371]/10 mt-auto">
                {study.external ? (
                  <a
                    href={study.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DB0D75] hover:text-[#B80A62] transition-colors"
                  >
                    {study.ctaLabel}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <Link
                    to={study.href}
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#DB0D75] hover:text-[#B80A62] transition-colors"
                  >
                    {study.ctaLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}

                {study.googleSearchUrl && (
                  <a
                    href={study.googleSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#134371] hover:text-[#DB0D75] transition-colors"
                  >
                    <Search className="w-3.5 h-3.5" />
                    Verify on Google
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <Link to="/projects">
          <Button variant="hero" size="lg" className="group">
            View All Case Studies
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
          </Button>
        </Link>
      </div>
    </section>
  );
}
