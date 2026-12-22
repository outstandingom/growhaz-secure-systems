import { isReportReady } from "@/lib/reportStatus";
import { useState, useEffect } from "react";
import { Seo } from "@/components/Seo";
import { Link } from "react-router-dom";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { useToast } from "@/hooks/use-toast";
import { useSpendCoins } from "@/hooks/useSpendCoins";
import { 
  Shield, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Lock,
  Globe,
  ArrowRight,
  Loader2,
  Info,
  LogIn,
  User as UserIcon,
  Phone,
  Coins,
  Clock,
  Zap
} from "lucide-react";

const scanTiers = [
  {
    id: "alpha-g5",
    name: "AlphaG5",
    price: 1999,
    description: "Evidence-Driven Security Scan",
    comingSoon: false,
    requiresApproval: false,
    tests: [
      "SQL Injection Testing",
      "XSS Detection",
      "Authentication Flaws",
      "IDOR Vulnerability",
      "CORS Misconfiguration",
      "Sensitive Data Exposure",
      "Security Headers Check",
      "SSL/TLS Analysis",
      "CSRF Detection",
      "Path Traversal & Open Redirect",
      "SSRF Detection",
      "CVSS v3.1 & OWASP Top 10 Mapping",
    ],
  },
  {
    id: "alpha-g5-pro",
    name: "AlphaG5 Pro",
    price: 4999,
    description: "Full DAST + JS Crawling",
    comingSoon: false,
    requiresApproval: false,
    tests: [
      "Everything in AlphaG5 (All 12 Core Scans)",
      "Deep JS / SPA Crawling (Playwright)",
      "DOM-Based XSS Detection",
      "Command Injection Testing",
      "SSTI (Template Injection)",
      "XXE (XML External Entity)",
      "Prototype Pollution Testing",
      "JWT Security Testing",
      "GraphQL Introspection & Abuse",
      "Mass Assignment Vulnerability",
      "Database / RLS Bypass Testing",
      "Business Logic Flaw Testing",
      "Race Condition Testing",
      "Rate Limiting & Brute-Force Check",
      "File Upload Vulnerability Testing",
      "WAF Detection & Bypass Analysis",
      "Error Disclosure & Evidence Capture",
    ],
  },
  {
    id: "alpha-g5-enterprise",
    name: "AlphaG5 Enterprise",
    price: 9999,
    description: "Full Penetration Testing",
    comingSoon: true,
    requiresApproval: true,
    tests: [
      "Everything in AlphaG5 Pro",
      "Full Pen-Test Simulation",
      "Custom Exploit Detection",
      "Remediation Report with Code Fixes",
    ],
  },
];

const outputs = [
  { icon: AlertTriangle, text: "Security risk level (Low / Medium / High)" },
  { icon: XCircle, text: "Vulnerable points with details" },
  { icon: Info, text: "Simple explanation of each issue" },
  { icon: CheckCircle2, text: "Actionable fix suggestions" },
];

export default function SecurityTools() {
  const [url, setUrl] = useState("");
  const [scannerName, setScannerName] = useState("");
  const [scannerPhone, setScannerPhone] = useState("");
  const [selectedTierId, setSelectedTierId] = useState<string>("alpha-g5");
  const [isScanning, setIsScanning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [enableJs, setEnableJs] = useState(false);
  const { toast } = useToast();
  const { spendCoins, balance } = useSpendCoins();

  const selectedTier = scanTiers.find((t) => t.id === selectedTierId) ?? scanTiers[0];

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
        if (session?.user) fetchProfile(session.user.id);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
      if (session?.user) fetchProfile(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) {
      setScannerName(data.full_name || "");
      setScannerPhone(data.phone || "");
    }
  };

  const handleScan = async () => {
    if (!url || !user || !scannerName.trim()) {
      toast({
        title: "Required Fields",
        description: "Please enter your name and the website URL.",
        variant: "destructive"
      });
      return;
    }

    if (selectedTier.comingSoon) {
      toast({
        title: "Coming Soon",
        description: `${selectedTier.name} is not yet available.`,
        variant: "destructive"
      });
      return;
    }

    if (selectedTier.requiresApproval) {
      toast({
        title: "Approval Required",
        description: `${selectedTier.name} requires approval.`,
        variant: "destructive"
      });
      return;
    }

    const success = await spendCoins(
      selectedTier.price,
      `Security Scan (${selectedTier.name}) - ${url}`
    );

    if (!success) return;

    setIsScanning(true);

    // STEP 1: Create scan request in database
    const { data, error } = await supabase
      .from("security_reports")
      .insert({
        user_id: user.id,
        website_url: url,
        scanner_name: scannerName.trim(),
        scanner_phone: scannerPhone.trim() || null,
        scan_type: selectedTier.id,
        vulnerabilities_found: 0,
        risk_level: "pending",
        report_data: null,
        report_status: "pending",
        report_url: null
      })
      .select()
      .single();

    if (error) {
      setIsScanning(false);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    try {
      // STEP 2: Call the edge function — all tiers now use the G5 engine (alpha-g3)
      const payload: any = { 
        url: url,
        reportId: data.id,
        scannerVersion: "alpha-g3"  // always dispatch to the new G5 DAST engine
      };

      // Enable JS crawling for Pro tier or if user opted in
      if (selectedTier.id === "alpha-g5-pro" || enableJs) {
        payload.enableJs = true;
      }

      const { data: functionData, error: functionError } = await supabase.functions.invoke(
        'trigger_security_scan',
        { body: payload }
      );

      if (functionError) {
        throw new Error(functionError.message);
      }

      setIsScanning(false);
      setShowResult(true);

      toast({
        title: "Scan Started",
        description: `${selectedTier.name} security scan has started. Results will appear in your profile soon.`
      });

    } catch (err) {
      setIsScanning(false);
      
      // Update the report status to failed
      await supabase
        .from("security_reports")
        .update({ 
          report_status: "failed",
          report_data: { error: err instanceof Error ? err.message : "Unknown error" }
        })
        .eq("id", data.id);

      toast({
        title: "Scan Failed",
        description: err instanceof Error ? err.message : "Could not start scanner.",
        variant: "destructive"
      });
    }
  };

  // Poll for report completion (optional - shows real-time updates)
  useEffect(() => {
    if (!showResult || !user) return;

    const checkReportStatus = async () => {
      const { data } = await supabase
        .from("security_reports")
        .select("report_status, risk_level, vulnerabilities_found")
        .eq("user_id", user.id)
        .eq("website_url", url)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (data && isReportReady(data.report_status)) {
        toast({
          title: "Report Ready!",
          description: `${selectedTier.name} scan completed with ${data.vulnerabilities_found} vulnerabilities found. Risk level: ${data.risk_level}`,
        });
      }
    };

    const interval = setInterval(checkReportStatus, 10000);
    return () => clearInterval(interval);
  }, [showResult, user, url, selectedTier.name, toast]);

  return (
    <Layout>
      <Seo
        title={"GrowHaz Security Tools — AlphaG5 Evidence-Driven DAST Engine"}
        description={"Run automated website security scans with GrowHaz AlphaG5. 21 detectors, confidence scoring, CVSS v3.1, OWASP mapping — get structured vulnerability reports with severity, evidence and remediation steps."}
        path="/security-tools"
      />
      {/* Hero */}
      <section className="section-container">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Shield className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">Security Tools</span>
          </div>
          
          <h1 className="section-title mb-6">
            Smart Website{" "}
            <span className="gradient-text">Security Testing</span> Tools
          </h1>
          
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto mb-6 lg:mb-12">
            GROWHAZ provides real, usable website security testing tools that help businesses 
            identify vulnerabilities before attackers do.
          </p>

          {/* Shared Mobile Visual Slot — real amCharts 3D Globe resizes here on <1024px */}
          <div
            data-mobile-hero-slot
            className="lg:hidden h-[290px] sm:h-[340px] w-full mb-4 pointer-events-none"
            aria-hidden="true"
          />

          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : !user ? (
            <div className="max-w-xl mx-auto">
              <div className="tech-corner-card border border-border p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                  <Lock className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-3">Login Required</h3>
                <p className="text-muted-foreground mb-6">
                  To use our security testing tools, please sign in or create an account first.
                </p>
                <Link to="/auth">
                  <Button variant="hero" size="lg">
                    <LogIn className="w-4 h-4 mr-2" />
                    Sign In / Register
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="max-w-5xl mx-auto space-y-8">
              {/* Step 1: Select Scan Tier */}
              <div className="space-y-4">
                <div className="text-center">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    Step 1 — Select Your Security Test
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                  {scanTiers.map((tier) => {
                    const isSelected = tier.id === selectedTier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        disabled={tier.comingSoon}
                        onClick={() => !tier.comingSoon && setSelectedTierId(tier.id)}
                        aria-pressed={isSelected}
                        className={`relative flex flex-col justify-between p-5 rounded-2xl border bg-card text-left transition-all ${
                          tier.comingSoon
                            ? "opacity-60 cursor-not-allowed border-border"
                            : isSelected
                              ? "border-2 border-primary ring-2 ring-primary/20 shadow-lg"
                              : "border-border hover:border-primary/50"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-3">
                            <div>
                              <h3 className="text-lg font-bold">{tier.name}</h3>
                              <p className="text-xs text-muted-foreground">{tier.description}</p>
                            </div>
                            {tier.comingSoon ? (
                              <Badge variant="secondary" className="shrink-0">
                                <Clock className="w-3 h-3 mr-1" />
                                Coming Soon
                              </Badge>
                            ) : isSelected ? (
                              <Badge className="shrink-0">Selected</Badge>
                            ) : null}
                          </div>

                          <div className="flex items-baseline gap-1.5 mb-4 pb-3 border-b border-border">
                            <Coins className="w-4 h-4 text-primary self-center" />
                            <span className="text-2xl font-bold text-primary">
                              {tier.price.toLocaleString()}
                            </span>
                            <span className="text-xs text-muted-foreground">coins</span>
                          </div>

                          <ul className="space-y-2">
                            {tier.tests.map((test) => {
                              const isBaseSummary = test.startsWith("Everything in ");
                              return (
                                <li
                                  key={test}
                                  className={`flex items-start gap-2 text-xs ${
                                    isBaseSummary
                                      ? "text-foreground font-medium"
                                      : "text-muted-foreground"
                                  }`}
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                                  <span>{test}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Enter Website & Run Scan */}
              <div className="tech-corner-card max-w-2xl mx-auto border border-border p-5 sm:p-6 space-y-5 text-left">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                  <div className="text-sm font-semibold">
                    Step 2 — Enter Website &amp; Details{" "}
                    <span className="text-primary">({selectedTier.name})</span>
                  </div>
                  {balance && (
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Balance: <span className="font-semibold text-foreground">{balance.balance} coins</span>
                      {!selectedTier.comingSoon && balance.balance < selectedTier.price && (
                        <span className="text-destructive ml-2">
                          (Need {selectedTier.price - balance.balance} more —{" "}
                          <Link to="/wallet" className="underline">Buy Coins</Link>)
                        </span>
                      )}
                    </p>
                  )}
                </div>

                {/* Website URL Input */}
                <div className="space-y-2">
                  <Label htmlFor="websiteUrl" className="flex items-center gap-2 text-sm">
                    <Globe className="w-4 h-4 text-muted-foreground" />
                    Website URL <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="bg-background border-border"
                  />
                </div>

                {/* Name and Phone Fields */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="scannerName" className="flex items-center gap-2 text-sm">
                      <UserIcon className="w-4 h-4 text-muted-foreground" />
                      Your Name <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="scannerName"
                      type="text"
                      placeholder="Your Name"
                      value={scannerName}
                      onChange={(e) => setScannerName(e.target.value)}
                      className="bg-background border-border"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="scannerPhone" className="flex items-center gap-2 text-sm">
                      <Phone className="w-4 h-4 text-muted-foreground" />
                      Phone Number
                    </Label>
                    <Input
                      id="scannerPhone"
                      type="tel"
                      placeholder="+91 9123456789"
                      value={scannerPhone}
                      onChange={(e) => setScannerPhone(e.target.value)}
                      className="bg-background border-border"
                    />
                  </div>
                </div>

                {/* AlphaG5 JS Option */}
                {selectedTier.id === "alpha-g5" && !selectedTier.comingSoon && (
                  <Label className="flex items-center gap-2 p-3 rounded-lg bg-[#F4F7FA] border border-border cursor-pointer">
                    <input
                      type="checkbox"
                      checked={enableJs}
                      onChange={(e) => setEnableJs(e.target.checked)}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-medium">Enable JavaScript Crawling</span>
                    <Zap className="w-4 h-4 text-primary ml-1" />
                  </Label>
                )}

                <Button
                  variant="hero"
                  size="lg"
                  onClick={handleScan}
                  disabled={
                    isScanning || !url || !scannerName.trim() || selectedTier.comingSoon ||
                    (balance ? balance.balance < selectedTier.price : true)
                  }
                  className="w-full"
                >
                  {isScanning ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Scanning...
                    </>
                  ) : selectedTier.comingSoon ? (
                    <>
                      <Clock className="w-4 h-4" />
                      Coming Soon
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      Run {selectedTier.name} — {selectedTier.price.toLocaleString()} Coins
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Result Display */}
      {showResult && (
        <section className="section-container pt-0">
          <div className="max-w-3xl mx-auto">
            <div className="tech-corner-card border border-border p-6 md:p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                <Clock className="w-8 h-8 text-primary animate-pulse" />
              </div>
              <h3 className="text-xl font-bold mb-3">Request Submitted Successfully!</h3>
              <p className="text-muted-foreground mb-2">
                Your website URL <strong className="text-foreground">{url}</strong> has been submitted for{" "}
                <strong className="text-foreground">{selectedTier.name}</strong> analysis.
              </p>
              <p className="text-muted-foreground mb-6">
                Our security team will review it and send you a detailed report. 
                You can check the status anytime in your <Link to="/profile" className="text-primary underline">Profile → Security Reports</Link>.
              </p>
              <div className="p-4 rounded-lg bg-[#F4F7FA] border border-border">
                <div className="flex items-center gap-2 justify-center text-sm text-muted-foreground">
                  <Info className="w-4 h-4 text-primary" />
                  <span>You will be notified once the report is ready.</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Output */}
      <section className="section-container">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">
            Output Provided
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {outputs.map((output) => (
              <div key={output.text} className="flex items-start gap-3 p-4 rounded-xl bg-card border border-border">
                <output.icon className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <span className="text-muted-foreground text-sm">{output.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section-container">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Need a Comprehensive Security Audit?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Our advanced security audit goes deeper to uncover hidden vulnerabilities 
            and provides detailed remediation strategies.
          </p>
          <Button variant="hero" size="xl">
            <Link to="/contact" className="flex items-center gap-2">
              Request Advanced Audit
              <ArrowRight className="w-4 h-4" />
            </Link>
          </Button>
        </div>
      </section>
    </Layout>
  );
                  } 
