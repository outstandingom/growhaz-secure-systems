import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Mail, MapPin, Github, Linkedin } from "lucide-react";
import { toast } from "sonner";

const footerLinks = {
  services: [
    { label: "Security Tools", href: "/security-tools" },
    { label: "Blockchain Verification", href: "/blockchain" },
    { label: "Enterprise Blockchain", href: "/blockchain-enterprise" },
    { label: "Development", href: "/development" },
    { label: "SEO Optimization", href: "/seo" },
    { label: "Automation", href: "/automation" },
    { label: "Marketing", href: "/marketing" },
    { label: "Forensic Whitepaper", href: "/forensic-whitepaper" },
  ],
  company: [
    { label: "About Us", href: "/about" },
    { label: "Founder", href: "/founder/om-uikey" },
    { label: "Projects", href: "/projects" },
    { label: "Pricing", href: "/pricing" },
    { label: "Contact", href: "/contact" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
};

export function Footer() {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success("Subscribed! You'll receive GrowHaz security & infrastructure updates.");
    setEmail("");
  };

  return (
    <footer className="bg-[#134371] text-[#D8E2EB] border-t-4 border-[#DB0D75]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-lg bg-white border border-[#DB0D75]/60 flex items-center justify-center shadow-sm overflow-hidden">
                <img
                  src="/growhaz-logo.webp"
                  alt="GROWHAZ Logo"
                  className="w-7 h-7 object-contain"
                />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                GROW<span className="text-[#DB0D75]">HAZ</span>
              </span>
            </Link>
            <p className="text-[#D8E2EB]/85 text-sm leading-relaxed mb-5">
              Not just building software. Building the security, trust, verification, and automation
              infrastructure businesses rely on.
            </p>
            <div className="space-y-2.5 text-sm text-[#D8E2EB] mb-5">
              <a
                href="mailto:contact@growhaz.com"
                className="flex items-center gap-2 hover:text-[#DB0D75] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#DB0D75] shrink-0" />
                <span>contact@growhaz.com</span>
              </a>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#DB0D75] shrink-0 mt-0.5" />
                <span>Madhya Pradesh, India · Bhopal · Indore · Betul</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <a
                href="https://github.com/outstandingom"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GrowHaz on GitHub"
                className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-[#DB0D75] hover:border-[#DB0D75] transition-colors"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GrowHaz on LinkedIn"
                className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-[#DB0D75] hover:border-[#DB0D75] transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="mailto:contact@growhaz.com"
                aria-label="Email GrowHaz"
                className="w-9 h-9 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-[#DB0D75] hover:border-[#DB0D75] transition-colors"
              >
                <Mail className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-bold uppercase tracking-wider text-sm text-white mb-4">
              Services
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.services.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-[#D8E2EB]/85 hover:text-[#DB0D75] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-bold uppercase tracking-wider text-sm text-white mb-4">
              Company
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link
                    to={link.href}
                    className="text-sm text-[#D8E2EB]/85 hover:text-[#DB0D75] transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="font-bold uppercase tracking-wider text-sm text-white mb-4">
              Stay Updated
            </h3>
            <p className="text-sm text-[#D8E2EB]/85 mb-4">
              Get the latest security insights, blockchain trust updates, and AI releases.
            </p>
            <form onSubmit={handleSubscribe} className="space-y-3" noValidate>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address for updates"
                className="w-full px-4 py-2.5 rounded-lg bg-white border border-white/25 text-sm text-[#134371] placeholder:text-[#546E8A] focus:outline-none focus:ring-2 focus:ring-[#DB0D75]"
              />
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-lg bg-[#DB0D75] text-white text-sm font-semibold hover:bg-[#B80A62] transition-colors shadow-sm cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/15 flex flex-col md:flex-row items-center justify-between gap-4 md:pr-24">
          <p className="text-sm text-[#D8E2EB]/80">
            © {new Date().getFullYear()} GROWHAZ. All rights reserved.
          </p>
          <div className="flex items-center gap-6 text-sm text-[#D8E2EB]/85">
            <Link to="/privacy-policy" className="hover:text-[#DB0D75] transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-[#DB0D75] transition-colors">
              Terms &amp; Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
