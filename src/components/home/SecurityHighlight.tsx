import { Link } from "react-router-dom";
import { Shield, CheckCircle2, AlertTriangle, Lock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const features = [
  { icon: CheckCircle2, label: "SQL Injection Testing" },
  { icon: CheckCircle2, label: "XSS Detection" },
  { icon: CheckCircle2, label: "Security Headers Check" },
  { icon: CheckCircle2, label: "Auth Flow Analysis" },
  { icon: CheckCircle2, label: "X-Header Exposure" },
];

export function SecurityHighlight() {
  return (
    <section className="section-container">
      <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        {/* Content */}
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-6">
            <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
            <Shield className="w-3.5 h-3.5 text-white" />
            <span className="text-xs font-semibold uppercase tracking-wider text-white">Top Priority</span>
          </div>

          <h2 className="section-title mb-6">
            Smart Website{" "}
            <span className="gradient-text">Security Testing</span> Tools
          </h2>

          <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
            GROWHAZ provides real, usable website security testing tools that help businesses 
            identify vulnerabilities before attackers do.
          </p>

          <div className="grid grid-cols-2 gap-3 mb-8">
            {features.map((feature) => (
              <div key={feature.label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white border border-[#134371]/15 shadow-sm">
                <feature.icon className="w-6 h-6 text-[#DB0D75]" />
                <span className="text-sm font-semibold text-[#134371] text-center">{feature.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Link to="/security-tools">
              <Button variant="hero" size="lg" className="group">
                Run Free Security Test
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" size="lg">
                Request Advanced Audit
              </Button>
            </Link>
          </div>
        </div>

        {/* Visual */}
        <div className="relative">
          <div className="tech-corner-card relative p-8 rounded-2xl">
            <div className="flex items-center gap-3 mb-6 pb-5 border-b border-[#134371]/15">
              <div className="w-3 h-3 rounded-full bg-[#DB0D75]" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-600" />
              <span className="text-sm text-[#546E8A] ml-2 font-mono font-medium">security-scanner.growhaz</span>
            </div>

            <div className="space-y-4 font-mono text-sm">
              <div className="flex items-center gap-2 text-[#546E8A]">
                <span className="text-[#DB0D75] font-bold">$</span>
                <span>Scanning target...</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>Security headers: OK</span>
              </div>
              <div className="flex items-center gap-2 text-amber-700 font-medium">
                <AlertTriangle className="w-4 h-4" />
                <span>X-Frame-Options: Missing</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                <span>SQL Injection: Protected</span>
              </div>
              <div className="flex items-center gap-2 text-emerald-700 font-medium">
                <Lock className="w-4 h-4" />
                <span>HTTPS: Enabled</span>
              </div>
              <div className="mt-6 p-4 rounded-xl bg-[#F4F7FA] border border-[#134371]/15">
                <div className="text-[#546E8A] text-xs uppercase tracking-wider font-semibold mb-1">Risk Level</div>
                <div className="text-2xl font-extrabold text-amber-700">MEDIUM</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
