// src/pages/Automation.tsx

import { useState } from "react";
import { Seo } from "@/components/Seo";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Zap,
  Smartphone,
  Search,
  ExternalLink,
  ArrowRight,
  Bot,
  Shield,
  ShieldCheck,
  MessageSquare,
  Download, // <-- added for meeting assistant
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { ConverterModal } from "@/components/ConverterModal";
import { ForensicScannerModal } from "@/components/ForensicScannerModal";
import {
  MobileArmorDownloadSection,
  MOBILE_ARMOR_APK_URL,
  useLatestMobileArmorRelease,
} from "@/components/MobileArmorDownloadSection";
import { TitleMarquee } from "@/components/TitleMarquee";

type Tool = {
  id: string;
  name: string;
  description: string;
  icon: React.ElementType;
  price: string;
  category: "automation" | "ai" | "workflow";
  url?: string;
  internal?: boolean;
  status?: "coming soon" | "new";
  ctaLabel?: string;
};

const tools: Tool[] = [
  {
    id: "growhaz-mobile-armor",
    name: "GrowHaz Mobile Armor & Verify App",
    description:
      "Official Android app with live outgoing DNS & tracker blocker, remote-access & OTP-spy tracer, installed APK data-exposure scanner, phishing link guard, offline OCR document verification, and built-in GrowHaz web portal.",
    icon: ShieldCheck,
    price: "Free (v2.0.0)",
    category: "automation",
    url: MOBILE_ARMOR_APK_URL,
    status: "new",
    ctaLabel: "Download APK",
  },
  {
    id: "whatsapp-ai-automation",
    name: "WhatsApp Business AI & DNA CRM",
    description:
      "Automate customer WhatsApp replies, bulk personalized CSV campaigns, and Supabase DNA Knowledge Graph profiles. Includes 3 Free Demos & ₹1–₹2/conv pricing.",
    icon: MessageSquare,
    price: "₹1–₹2 / conv",
    category: "automation",
    internal: true,
    status: "new",
  },
  {
    id: "web-to-apk",
    name: "Website to App Converter",
    description:
      "Turn any website into an Android APK with your custom logo & in-app browser. Need Push Notifications (₹4,999) or Play Store publishing (₹9,999)? Contact our team.",
    icon: Smartphone,
    price: "Free (Custom ₹99)",
    category: "automation",
    internal: true,
    status: "new",
  },
  {
    id: "forensic-scanner",
    name: "Forensic File Scanner",
    description:
      "Upload an image or PDF for deep forensic analysis – detects tampering, metadata anomalies, AI-generated content, and more.",
    icon: Shield,
    price: "Free",
    category: "automation",
    internal: true,
    status: "new",
  },
  {
    id: "meeting-assistant", // <-- new tool
    name: "AI Meeting Assistant",
    description:
      "Download our AI Meeting Assistant Android app. Record meetings, generate AI summaries, OCR documents, and chat with your meeting notes.",
    icon: Download,
    price: "Paid",
    category: "automation",
    url: "https://github.com/outstandingom/meeting_assistent/releases/latest/download/app-debug.apk",
    status: "new",
  },
  {
    id: "ai-social-poster",
    name: "AI Social Media Poster",
    description:
      "Automatically generate and post engaging content to Twitter, LinkedIn, and Facebook using AI.",
    icon: Bot,
    price: "$19/mo",
    category: "ai",
    url: "#",
    status: "coming soon",
  },
  // ... add any other existing tools here (keep them unchanged)
];

export default function Automation() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [isConverterOpen, setIsConverterOpen] = useState(false);
  const [isForensicOpen, setIsForensicOpen] = useState(false);
  const latestArmor = useLatestMobileArmorRelease();

  const resolvedTools = tools.map((tool) =>
    tool.id === "growhaz-mobile-armor"
      ? { ...tool, url: latestArmor.apkUrl, price: `Free (${latestArmor.version})` }
      : tool
  );

  const filteredTools = resolvedTools.filter((tool) =>
    `${tool.name} ${tool.description}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const handleToolClick = (tool: Tool) => {
    if (tool.internal) {
      if (tool.id === "web-to-apk") {
        setIsConverterOpen(true);
      } else if (tool.id === "forensic-scanner") {
        setIsForensicOpen(true);
      } else if (tool.id === "whatsapp-ai-automation") {
        navigate("/automation/whatsapp");
      }
    } else if (tool.url && tool.url !== "#") {
      window.open(tool.url, "_blank");
    }
  };

  return (
    <Layout>
      <Seo
        title={"Automation Tools — Mobile Armor App, APK Converter & AI Tools | GrowHaz"}
        description={"Download the free GrowHaz Mobile Armor & Verify Android app (v2.0.0), convert any website into an Android APK, run forensic file scans, and use AI automation tools built by GrowHaz."}
        path="/automation"
      />
      {/* Hero Section – left half on desktop so right half-screen Business Neural Network has a clean stage */}
      <section className="section-container px-4 sm:px-6">
        <div className="max-w-2xl lg:max-w-[46%] mx-auto lg:mx-0 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-4 sm:mb-6">
            <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
            <Zap className="w-3.5 h-3.5 text-white" />
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-white">
              AI Automation Engine
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black uppercase tracking-tight text-[#134371] mb-4 sm:mb-6 leading-tight">
            Discover &amp; Sell{" "}
            <span className="text-[#DB0D75]">Automated Tools</span>
          </h1>

          <p className="text-sm sm:text-base font-medium text-[#2B4563] max-w-xl mx-auto lg:mx-0 px-2 lg:px-0">
            Explore a curated collection of automation tools, AI workflows, and
            intelligent agents. Find the perfect solution to supercharge your
            productivity – or list your own and start earning.
          </p>

          {/* Search Bar – full width on mobile */}
          <div className="mt-6 sm:mt-8 max-w-md mx-auto lg:mx-0 relative px-2 sm:px-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search tools, workflows, AI agents..."
              className="pl-10 h-11 sm:h-12 rounded-xl bg-white/95 border-border/60 focus:border-primary w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Shared Mobile Visual Slot — real AI Neural Network resizes here on <1024px */}
          <div
            data-mobile-hero-slot
            className="lg:hidden h-[235px] sm:h-[280px] w-full pointer-events-none"
            aria-hidden="true"
          />

          <TitleMarquee />
        </div>
      </section>

      {/* Tools Grid – responsive columns, gap, and card padding */}
      <section className="section-container px-4 sm:px-6 pt-0">
        {filteredTools.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No tools found matching your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredTools.map((tool) => {
              const Icon = tool.icon;
              return (
                <div
                  key={tool.id}
                  className="tech-corner-card group relative p-4 sm:p-6 border border-border hover:border-primary/40 transition-all hover:shadow-lg hover:shadow-primary/5 flex flex-col"
                >
                  {tool.status && (
                    <span className="absolute top-2 right-2 sm:top-3 sm:right-3 text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full bg-primary/10 text-primary">
                      {tool.status}
                    </span>
                  )}

                  <div className="flex items-start justify-between">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                      <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <span className="text-xs sm:text-sm font-medium text-primary bg-primary/5 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full">
                      {tool.price}
                    </span>
                  </div>

                  <h3 className="mt-3 sm:mt-4 text-base sm:text-lg font-semibold">
                    {tool.name}
                  </h3>
                  <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-muted-foreground flex-1">
                    {tool.description}
                  </p>

                  {/* Button – full width on mobile, inline on larger screens */}
                  <div className="mt-4 sm:mt-6">
                    <Button
                      variant="default"
                      size="sm"
                      className="w-full sm:w-auto rounded-full gap-1.5 text-sm"
                      onClick={() => handleToolClick(tool)}
                      disabled={tool.url === "#" && !tool.internal}
                    >
                      {tool.ctaLabel ?? (tool.internal ? "Open Tool" : "Use Tool")}
                      {tool.ctaLabel === "Download APK" ? (
                        <Download className="w-3.5 h-3.5" />
                      ) : (
                        !tool.internal && tool.url && tool.url !== "#" && (
                          <ExternalLink className="w-3.5 h-3.5" />
                        )
                      )}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Official Android App Showcase & Direct APK Download */}
      <section className="section-container px-4 sm:px-6 pt-0">
        <MobileArmorDownloadSection />
      </section>

      {/* Featured Dedicated Automation Service Banner */}
      <section className="section-container px-4 sm:px-6 pt-0">
        <div className="max-w-5xl mx-auto rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/30 via-card to-indigo-950/20 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-700">
              <MessageSquare className="w-4 h-4" />
              Flagship Automation Service
            </span>
            <h2 className="text-xl sm:text-2xl font-bold">
              WhatsApp Business AI &amp; DNA Knowledge Graph
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Dedicated WhatsApp automation service with 3 free demos, ₹1–₹2/conversation pricing,
              persistent Supabase memory, and OpenRouter prompt-injection protection.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/automation/whatsapp">
              <Button className="rounded-full gap-2">
                Open WhatsApp Automation
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link to="/mentorship?service=whatsapp-automation">
              <Button variant="outline" className="rounded-full">
                Hire Setup Mentor
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section – mobile padding & full-width button */}
      <section className="section-container px-4 sm:px-6 bg-white/95">
        <div className="max-w-3xl mx-auto text-center py-4 sm:py-0">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold mb-3 sm:mb-4">
            Have a Tool to <span className="gradient-text">Sell</span>?
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mb-6 sm:mb-8 max-w-xl mx-auto px-2">
            Join our marketplace and reach thousands of users looking for
            automation solutions. We handle payment, hosting, and delivery.
          </p>
          <Link to="/contact" className="block sm:inline-block">
            <Button
              variant="hero"
              size="xl"
              className="w-full sm:w-auto justify-center"
            >
              Become a Seller
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Modals */}
      <ConverterModal
        isOpen={isConverterOpen}
        onClose={() => setIsConverterOpen(false)}
      />
      <ForensicScannerModal
        isOpen={isForensicOpen}
        onClose={() => setIsForensicOpen(false)}
      />
    </Layout>
  );
}
