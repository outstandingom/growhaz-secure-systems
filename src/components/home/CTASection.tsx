import { Link } from "react-router-dom";
import { ArrowRight, Shield, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CTASection() {
  return (
    <section className="section-container">
      <div className="relative rounded-2xl bg-[#134371] border-2 border-[#DB0D75]/70 shadow-lg p-8 md:p-12 lg:p-16 overflow-hidden text-white">
        <div className="absolute inset-0 grid-pattern opacity-15 pointer-events-none" />
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-[#DB0D75] text-white mb-6">
            <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
            <Zap className="w-3.5 h-3.5 text-[#DB0D75]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-white">
              Ready to Get Started?
            </span>
          </div>

          <h2 className="text-3xl md:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-white mb-5">
            Ready to Secure and{" "}
            <span className="text-[#DB0D75]">Scale Your System?</span>
          </h2>

          <p className="text-base sm:text-lg text-[#D8E2EB] mb-8 max-w-2xl mx-auto leading-relaxed">
            Whether you need a security audit, on-chain document verification, human-like WhatsApp
            AI automation, or a high-ranking web platform — let&apos;s build infrastructure your
            business can rely on.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/contact" className="w-full sm:w-auto">
              <Button variant="hero" size="xl" className="group w-full sm:w-auto">
                Schedule a Free Consultation
                <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/security-tools" className="w-full sm:w-auto">
              <Button
                variant="outline"
                size="xl"
                className="w-full sm:w-auto bg-transparent border-white text-white hover:bg-white hover:text-[#134371]"
              >
                <Shield className="w-5 h-5" />
                Run Security Scanner
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
