import { Seo } from "@/components/Seo";
import { Layout } from "@/components/layout/Layout";
import { HeroSection } from "@/components/home/HeroSection";
import { TrustProofBar } from "@/components/home/TrustProofBar";
import { ServicesOverview } from "@/components/home/ServicesOverview";
import { SystemIntegrationSection } from "@/components/home/SystemIntegrationSection";
import { SecurityHighlight } from "@/components/home/SecurityHighlight";
import { ProjectsPreview } from "@/components/home/ProjectsPreview";
import { ProcessTimelineSection } from "@/components/home/ProcessTimelineSection";
import { WhyGrowhazSection } from "@/components/home/WhyGrowhazSection";
import { FaqSection, homeFaq } from "@/components/home/FaqSection";
import { CTASection } from "@/components/home/CTASection";

const Index = () => {
  return (
    <Layout>
      <Seo
        title="GrowHaz — Infrastructure Technology Company | Security, Trust, Verification & Automation"
        description="Not just building software — GrowHaz builds the cybersecurity, blockchain document verification, human-like DNA-memory AI automation, and technical SEO infrastructure businesses rely on."
        path="/"
        faq={homeFaq}
      />
      <HeroSection />
      <TrustProofBar />
      <ServicesOverview />
      <SystemIntegrationSection />
      <SecurityHighlight />
      <ProjectsPreview />
      <ProcessTimelineSection />
      <WhyGrowhazSection />
      <FaqSection />
      <CTASection />
    </Layout>
  );
};

export default Index;
