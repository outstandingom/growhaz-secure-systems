import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { 
  Info, 
  Shield,
  ShieldAlert,
  Waves,
  Compass,
  GitMerge,
  Code2,
  Search,
  Zap,
  ArrowRight,
  Target,
  CheckCircle2
} from "lucide-react";
import { Link } from "react-router-dom";

const values = [
  { icon: Shield, title: "Security First" },
  { icon: Code2, title: "Real Development" },
  { icon: Search, title: "SEO Results" },
  { icon: Zap, title: "Automation Focus" },
];

const stats = [
  { value: "50+", label: "Projects Delivered" },
  { value: "100%", label: "Security Focus" },
  { value: "10+", label: "Active Tools" },
  { value: "5+", label: "Years Experience" },
];

const bhopalLessons = [
  {
    icon: ShieldAlert,
    title: "Security Can Never Be an Afterthought",
    tag: "The 1984 Lesson",
    description:
      "Cutting corners on safety leaves silent risk until it is too late. Proactive AlphaG5 testing is survival, not optional overhead.",
  },
  {
    icon: Waves,
    title: "Engineer for Longevity, Not Quick Fixes",
    tag: "Bhojtal Standard",
    description:
      "Bhojtal has served Bhopal for nearly 1,000 years because its foundation was sound. We build scalable systems and permanent on-chain proof.",
  },
  {
    icon: Compass,
    title: "Modernize Without Waiting for Permission",
    tag: "Era of the Begums",
    description:
      "World-class cybersecurity, AI automation, and trust infrastructure can be engineered right from Bhopal without waiting for Bengaluru or Silicon Valley.",
  },
  {
    icon: GitMerge,
    title: "Bridge the Old and the New",
    tag: "Old & New Bhopal",
    description:
      "We help traditional Indian businesses and MSMEs adopt AI, security, and SEO safely — integrating into the software they already use.",
  },
];

export default function About() {
  return (
    <Layout>
      <Seo
        title={"About GrowHaz — Built in Bhopal | Security, AI & Trust Infrastructure"}
        description={"Built in Bhopal, Madhya Pradesh. GrowHaz, founded by Om Uikey, integrates AlphaG5 website security scanning, Arbitrum One blockchain verification, WhatsApp/Instagram AI automation, and SEO/AEO/GEO into existing business software."}
        path="/about"
      />
      {/* Hero */}
      <section className="section-container">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Info className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">About Us</span>
          </div>
          
          <h1 className="section-title mb-6">
            About <span className="gradient-text">GROWHAZ</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            GROWHAZ focuses on security, real development, SEO results, and automation — not theory.
            We build solutions that actually work.
          </p>
        </div>
      </section>

      {/* Built in Bhopal — Our Story */}
      <section className="section-container pt-0">
        <div className="max-w-5xl mx-auto">
          <div className="tech-corner-card p-6 sm:p-8 border border-[#134371]/15 mb-6">
            <div className="text-center max-w-3xl mx-auto mb-7">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#134371] border border-[#DB0D75]/70 text-white mb-4">
                <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-white">
                  Our Story · Built in Bhopal
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#134371] mb-3">
                Four Lessons from Bhopal&apos;s History
              </h2>
              <blockquote className="text-base sm:text-lg font-semibold italic text-[#2B4563] leading-relaxed">
                &ldquo;Built in Bhopal, where history taught us that safety is never optional and great engineering is built to last.&rdquo;
              </blockquote>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {bhopalLessons.map((lesson) => (
                <div
                  key={lesson.title}
                  className="p-5 rounded-xl bg-[#F4F7FA] border border-[#134371]/15 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-lg bg-[#134371] flex items-center justify-center shrink-0">
                      <lesson.icon className="w-4 h-4 text-[#DB0D75]" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white border border-[#134371]/15 text-[#134371]">
                      {lesson.tag}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#134371] leading-snug mt-1">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-[#2B4563] leading-relaxed">
                    {lesson.description}
                  </p>
                </div>
              ))}
            </div>

            <div className="text-center">
              <Link
                to="/blog/ai-automation-cybersecurity-services-in-bhopal"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#DB0D75] hover:text-[#B80A62] hover:underline"
              >
                Read Our Bhopal Engineering &amp; AI Integration Guide
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="section-container pt-0">
        <div className="max-w-3xl mx-auto">
          <div className="tech-corner-card p-8 border border-border">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <h2 className="text-2xl font-bold">Our Mission</h2>
            </div>
            <p className="text-muted-foreground leading-relaxed mb-6">
              We believe that every startup and business deserves access to secure, well-built technology.
              Our mission is to provide real, tangible solutions that help businesses grow securely and efficiently.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                "Security testing tools that identify real vulnerabilities",
                "Real startup systems that solve actual problems",
                "SEO-optimized websites that rank and convert",
                "Automation tools that save time and reduce errors",
              ].map((item) => (
                <div key={item} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border">
                  <CheckCircle2 className="w-6 h-6 text-primary" />
                  <span className="text-sm font-medium text-center">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Founder */}
      <section className="section-container pt-0">
        <div className="max-w-3xl mx-auto">
          <div className="tech-corner-card p-6 md:p-8 border border-border flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            <div className="relative w-32 h-32 shrink-0 rounded-2xl border border-border bg-card overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-primary/5" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl font-bold gradient-text">OU</span>
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold">Om Uikey</h2>
              <p className="text-primary font-medium">Founder &amp; CEO — GrowHaz</p>
              <p className="text-xs text-muted-foreground mt-1 mb-3">
                Software Developer • AI Builder • Cybersecurity Researcher • Entrepreneur
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed mb-5">
                Om Uikey is the Founder &amp; CEO of GrowHaz, working across software development, artificial
                intelligence, cybersecurity, blockchain, automation and technology research.
              </p>
              <Link to="/founder/om-uikey">
                <Button variant="hero" size="default">
                  Meet the Founder
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>



      {/* Values */}
      <section className="section-container bg-white/95">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            What We <span className="gradient-text">Stand For</span>
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {values.map((value, index) => (
            <div
              key={value.title}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <value.icon className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium">{value.title}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="section-container">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border">
              <span className="text-2xl md:text-3xl font-bold gradient-text">{stat.value}</span>
              <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="section-container">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Ready to Work Together?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Let's discuss how GROWHAZ can help your business grow securely.
          </p>
          <Link to="/contact">
            <Button variant="hero" size="xl">
              Get in Touch
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>
    </Layout>
  );
}
