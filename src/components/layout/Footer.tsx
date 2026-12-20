import { Link } from "react-router-dom";
import { Shield, Mail } from "lucide-react";

const footerLinks = {
  services: [
    { label: "Security Tools", href: "/security-tools" },
    { label: "Development", href: "/development" },
    { label: "SEO Optimization", href: "/seo" },
    { label: "Automation", href: "/automation" },
    { label: "Marketing", href: "/marketing" },
    { label: "Forensic Whitepaper", href: "/forensic-whitepaper" },
  ],
  company: [
    { label: "About Us", href: "/about" },
    { label: "Projects", href: "/projects" },
    { label: "Pricing", href: "/pricing" },
    { label: "Contact", href: "/contact" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
};

export function Footer() {
  return (
    <footer className="bg-[#134371] text-[#D8E2EB] border-t-4 border-[#DB0D75]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-lg bg-white border border-[#DB0D75]/60 flex items-center justify-center shadow-sm">
                <Shield className="w-5 h-5 text-[#DB0D75]" />
              </div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                GROW<span className="text-[#DB0D75]">HAZ</span>
              </span>
            </Link>
            <p className="text-[#D8E2EB]/85 text-sm leading-relaxed mb-6">
              Secure your website. Build smart systems. Grow with GROWHAZ.
            </p>
            <div className="space-y-3 text-sm text-[#D8E2EB]">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#DB0D75]" />
                <span>contact@growhaz.com</span>
              </div>
            </div>
          </div>

          {/* Services */}
          <div>
            <h3 className="font-bold uppercase tracking-wider text-sm text-white mb-4">
              Services
            </h3>
            <ul className="space-y-3">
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
            <ul className="space-y-3">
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
              Get the latest security insights and updates.
            </p>
            <form className="space-y-3">
              <input
                type="email"
                placeholder="Enter your email"
                className="w-full px-4 py-2.5 rounded-lg bg-white border border-white/25 text-sm text-[#134371] placeholder:text-[#546E8A] focus:outline-none focus:ring-2 focus:ring-[#DB0D75]"
              />
              <button
                type="submit"
                className="w-full px-4 py-2.5 rounded-lg bg-[#DB0D75] text-white text-sm font-semibold hover:bg-[#B80A62] transition-colors shadow-sm"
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
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
