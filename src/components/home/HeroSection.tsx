import { Link } from "react-router-dom";
import { Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GrowHazGlobe } from "./GrowHazGlobe";

export function HeroSection() {
  return (
    <section className="relative min-h-[88vh] flex items-center overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Side: Badge, Headline, Subheading, Chamfered CTAs */}
          <div className="lg:col-span-6 text-center lg:text-left">
            {/* Slanted Parallelogram Tech Badge */}
            <div className="inline-flex items-center gap-2 mb-6 animate-fade-in">
              <div className="inline-flex items-center gap-2.5 px-5 py-2 bg-[#134371] border-[1.5px] border-[#DB0D75] -skew-x-12 shadow-sm">
                <div className="skew-x-12 inline-flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-white" />
                  <span className="text-xs sm:text-sm font-semibold tracking-wide text-white">
                    Security-First Development
                  </span>
                </div>
              </div>
              <span className="h-9 w-1.5 bg-[#DB0D75] -skew-x-12 inline-block" aria-hidden="true" />
            </div>

            {/* High-Impact Italic Uppercase Headline with Fuchsia Underlines */}
            <h1
              className="text-4xl sm:text-5xl xl:text-6xl font-black italic uppercase tracking-tight text-[#134371] leading-[1.12] mb-6 animate-fade-in"
              style={{ animationDelay: "0.1s" }}
            >
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">SECURE</span>{" "}
              YOUR WEBSITE.
              <br />
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">BUILD</span>{" "}
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">SMART</span>{" "}
              SYSTEMS.
              <br />
              <span className="inline-block border-b-4 border-[#DB0D75] pb-0.5">GROW WITH</span>{" "}
              GROWHAZ.
            </h1>

            {/* Subheading */}
            <p
              className="text-base sm:text-lg text-[#2B4563] max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed font-medium animate-fade-in"
              style={{ animationDelay: "0.2s" }}
            >
              GROWHAZ helps startups and businesses test website security, build secure web applications,
              rank on Google using SEO, and automate repetitive business tasks.
            </p>

            {/* Chamfered CTA Buttons */}
            <div
              className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 sm:gap-4 max-w-xl mx-auto lg:mx-0 animate-fade-in"
              style={{ animationDelay: "0.3s" }}
            >
              <Link to="/security-tools" className="w-full sm:w-auto">
                <Button variant="hero" size="xl" className="group w-full sm:w-auto">
                  Test Website Security
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link to="/blockchain" className="w-full sm:w-auto">
                <Button variant="heroOutline" size="xl" className="w-full sm:w-auto">
                  <Lock className="w-5 h-5" />
                  Verify Document
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Side: Theme-Matched Interactive amCharts 5 3D Globe */}
          <div className="lg:col-span-6 w-full animate-fade-in" style={{ animationDelay: "0.2s" }}>
            <GrowHazGlobe />
          </div>
        </div>

        {/* Chamfered Stat Cards with Pink Top-Left & Deep Blue Bottom-Right Double-Line Brackets */}
        <div
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-12 pt-10 border-t border-[#134371]/15 animate-fade-in"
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
              className="tech-corner-card flex flex-col items-center justify-center gap-1.5 px-4 py-6 transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <span className="text-3xl md:text-4xl font-black tracking-tight text-[#134371]">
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
