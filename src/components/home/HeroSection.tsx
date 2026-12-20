import { Link } from "react-router-dom";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function HeroSection() {
  return (
    <section className="relative min-h-[calc(100vh-72px)] flex items-center overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 py-6 sm:py-8 lg:py-8">
        <div className="max-w-2xl lg:max-w-[54%] text-center lg:text-left mx-auto lg:mx-0">
          {/* Slanted Parallelogram Tech Badge */}
          <div className="inline-flex items-center gap-2 mb-4 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#134371] border-[1.5px] border-[#DB0D75] -skew-x-12 shadow-sm">
              <div className="skew-x-12 inline-flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-white" />
                <span className="text-xs font-semibold tracking-wide text-white">
                  Infrastructure Technology Company
                </span>
              </div>
            </div>
            <span className="h-7 w-1.5 bg-[#DB0D75] -skew-x-12 inline-block" aria-hidden="true" />
          </div>

          {/* High-Impact 3-Line Italic Uppercase Headline (fits 1280x720 cleanly) */}
          <h1
            className="text-3xl sm:text-4xl md:text-[44px] lg:text-[48px] xl:text-[56px] font-black italic uppercase tracking-tight text-[#134371] leading-[1.1] mb-4 animate-fade-in"
            style={{ animationDelay: "0.1s" }}
          >
            <span className="block sm:whitespace-nowrap">
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">SECURE</span>{" "}
              YOUR WEBSITE.
            </span>
            <span className="block sm:whitespace-nowrap mt-1">
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">BUILD</span>{" "}
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">SMART</span>{" "}
              SYSTEMS.
            </span>
            <span className="block sm:whitespace-nowrap mt-1">
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">GROW WITH</span>{" "}
              GROWHAZ.
            </span>
          </h1>

          {/* Subheading */}
          <p
            className="text-sm sm:text-base lg:text-[17px] text-[#2B4563] max-w-xl mx-auto lg:mx-0 mb-6 leading-relaxed font-medium animate-fade-in"
            style={{ animationDelay: "0.2s" }}
          >
            Not just building software — building the security, blockchain trust, AI automation,
            and SEO infrastructure businesses rely on to grow.
          </p>

          {/* Unified Primary & Secondary Buttons */}
          <div
            className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 max-w-xl mx-auto lg:mx-0 animate-fade-in"
            style={{ animationDelay: "0.3s" }}
          >
            <Link to="/security-tools" className="w-full sm:w-auto">
              <Button variant="hero" size="lg" className="group w-full sm:w-auto">
                Test Website Security
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/blockchain" className="w-full sm:w-auto">
              <Button variant="heroOutline" size="lg" className="w-full sm:w-auto bg-white/80">
                <Lock className="w-4 h-4" />
                Verify Document
              </Button>
            </Link>
          </div>
        </div>

        {/* Chamfered Stat Cards — compact so all 4 stay visible above the fold */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-7 sm:mt-9 pt-5 sm:pt-6 border-t border-[#134371]/15 animate-fade-in"
          style={{ animationDelay: "0.4s" }}
        >
          {[
            { number: "50", symbol: "+", label: "Projects Delivered" },
            { number: "100", symbol: "%", label: "Security Focused" },
            { number: "10", symbol: "+", label: "Active Tools" },
            { number: "24", symbol: "/7", label: "Support" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="tech-corner-card flex flex-col items-center justify-center gap-1 px-3 py-3.5 sm:py-4 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-[#134371]">
                {stat.number}
                <span className="text-[#DB0D75]">{stat.symbol}</span>
              </span>
              <span className="text-xs sm:text-sm font-medium text-[#546E8A]">
                {stat.label}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
