import { Link } from "react-router-dom";
import { ArrowRight, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="section-container">
      <div className="tech-corner-card relative rounded-3xl p-8 md:p-12 lg:p-16 overflow-hidden">
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-6">
            <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
            <Zap className="w-3.5 h-3.5 text-white" />
            <span className="text-xs font-semibold uppercase tracking-wider text-white">
              Ready to Get Started?
            </span>
          </div>

          <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-[#134371] mb-6">
            Let&apos;s Build Something{" "}
            <span className="text-[#DB0D75]">Secure &amp; Scalable</span>
          </h2>

          <p className="text-lg text-[#2B4563] mb-8 max-w-2xl mx-auto">
            Whether you need a security audit, a new website, or automation tools — GROWHAZ has you covered.
            Get in touch today and let&apos;s discuss your project.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/contact">
              <Button variant="hero" size="xl" className="group">
                Get a Free Consultation
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/security-tools">
              <Button variant="heroOutline" size="xl">
                <Shield className="w-5 h-5" />
                Try Security Scanner
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
