import { Layout } from "@/components/layout/Layout";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  CheckCircle2, 
  ExternalLink,
  ArrowRight,
  Globe,
  TrendingUp,
  FileText,
  Link as LinkIcon
} from "lucide-react";
import { Link } from "react-router-dom";

const onPageSEO = [
  "Meta tags optimization",
  "Page structure optimization",
  "Keyword research & optimization",
  "Performance optimization",
  "Mobile-first indexing",
];

const offPageSEO = [
  "Quality backlink building",
  "Local SEO optimization",
  "Google ranking strategy",
  "Domain authority building",
  "Content marketing",
];

const projects = [
  {
    title: "Student Management System",
    url: "https://outstandingom.github.io/Stumanagement.github.io/",
    description: "On-page SEO implemented. Structure & performance optimized.",
    status: "SEO Implemented",
  },
  {
    title: "Agriculture Web App",
    url: "https://outstandingom.github.io/Agritech.github.io/",
    description: "On-page SEO done. SEO-friendly UI structure.",
    status: "SEO Optimized",
  },
  {
    title: "Khandelwal Borewells",
    url: "https://khandelwalborewells.in",
    description: "Ranking for multiple keywords with only basic SEO.",
    status: "Ranking Live",
    keywords: [
      "Best borewell services in Bhopal",
      "Borewell services in Neelbad",
      "Borewell services in Ratibad",
      "Borewell services in Sehore",
    ],
  },
  {
    title: "Sakuntala Website",
    url: "https://outstandingom.github.io/Sakuntala.guthub.io/",
    description: "Domain acquisition handled. SEO-ready domain planning.",
    status: "Domain Ready",
  },
  {
    title: "Land Measurement Website",
    url: "https://outstandingom.github.io/Location.guthub.io/",
    description: "SEO-friendly location-based structure implemented.",
    status: "SEO Structure",
  },
  {
    title: "Restaurant Website",
    url: "https://outstandingom.github.io/not.github.io/",
    description: "JaiswalRestaurant.com branding reference.",
    status: "Branding Done",
  },
];

export default function SEO() {
  return (
    <Layout>
      <Seo
        title={"SEO & AEO Services — GrowHaz"}
        description={"Technical SEO, local ranking and answer-engine optimisation from GrowHaz so your business is found by both search engines and AI assistants."}
        path="/seo"
      />
      {/* Hero */}
      <section className="section-container">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 mb-6">
            <Search className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium text-primary">SEO Services</span>
          </div>
          
          <h1 className="section-title mb-6">
            SEO Optimization —{" "}
            <span className="gradient-text">On-Page & Off-Page</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Proven SEO strategies that help your business rank higher on Google.
            Real results from real projects.
          </p>
        </div>
      </section>

      {/* Services */}
      <section className="section-container pt-0">
        <div className="grid md:grid-cols-2 gap-8">
          {/* On-Page SEO */}
          <div className="p-8 rounded-2xl bg-card border border-border">
            <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border mb-6">
              <FileText className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium">On-Page SEO</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {onPageSEO.map((item) => (
                <div key={item} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/95 border border-border">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium text-center">{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Off-Page SEO */}
          <div className="p-8 rounded-2xl bg-card border border-border">
            <div className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/95 border border-border mb-6">
              <LinkIcon className="w-6 h-6 text-primary" />
              <span className="text-sm font-medium">Off-Page SEO</span>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {offPageSEO.map((item) => (
                <div key={item} className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white/95 border border-border">
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium text-center">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Real SEO Projects */}
      <section className="section-container bg-white/95">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            📊 Real SEO <span className="gradient-text">Projects</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            These projects prove that ranking is possible even with basic SEO when structure is correct.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {projects.map((project, index) => (
            <div
              key={project.title}
              className="flex flex-col items-center gap-3 p-4 rounded-xl bg-white/95 border border-border animate-fade-in"
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <Globe className="w-6 h-6 text-primary" />
              <span className="text-xs font-medium text-primary">{project.status}</span>
              <h3 className="text-sm font-semibold text-center">{project.title}</h3>
              <p className="text-xs text-muted-foreground text-center">{project.description}</p>
              
              {project.keywords && (
                <div className="w-full">
                  {project.keywords.map((keyword) => (
                    <div key={keyword} className="flex items-center gap-1 text-xs text-muted-foreground">
                      <TrendingUp className="w-3 h-3 text-primary flex-shrink-0" />
                      <span className="truncate">{keyword}</span>
                    </div>
                  ))}
                </div>
              )}

              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-auto"
              >
                Visit Site
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="section-container">
        <div className="text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Ready to Rank Higher on Google?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Let's analyze your website and create an SEO strategy that delivers real results.
          </p>
          <Link to="/contact">
            <Button variant="hero" size="xl">
              Get SEO Analysis
              <ArrowRight className="w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>
    </Layout>
  );
}
