import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

// Eagerly load primary navigation pages so switching routes is instant (no blank flash)
import Index from "./pages/Index";
import SecurityTools from "./pages/SecurityTools";
import Blockchain from "./pages/Blockchain";
import Automation from "./pages/Automation";
import Mentorship from "./pages/Mentorship";
import Blog from "./pages/Blog";
import Pricing from "./pages/Pricing";
import Contact from "./pages/Contact";
import About from "./pages/About";

// Secondary / heavy routes remain code-split with a transparent Suspense fallback
const Development = lazy(() => import("./pages/Development"));
const SEO = lazy(() => import("./pages/SEO"));
const WhatsAppAutomation = lazy(() => import("./pages/WhatsAppAutomation"));
const Marketing = lazy(() => import("./pages/Marketing"));
const Projects = lazy(() => import("./pages/Projects"));
const Auth = lazy(() => import("./pages/Auth"));
const Profile = lazy(() => import("./pages/Profile"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const EnterpriseBlockchain = lazy(() => import("./pages/EnterpriseBlockchain"));
const VerifyDocument = lazy(() => import("./pages/VerifyDocument"));
const LearningRequests = lazy(() => import("./pages/LearningRequests"));
const Terms = lazy(() => import("./pages/Terms"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Wallet = lazy(() => import("./pages/Wallet"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const OrgDashboard = lazy(() => import("./pages/OrgDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ForensicWhitepaper = lazy(() => import("./pages/ForensicWhitepaper"));
const FounderOmUikey = lazy(() => import("./pages/FounderOmUikey"));

import { FloatingInvestButton } from "@/components/FloatingInvestButton";
import { NeuralBackground } from "@/components/background/NeuralBackground";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

const queryClient = new QueryClient();

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <ScrollToTop />
        <NeuralBackground />
        <FloatingInvestButton />
        <div className="min-h-screen flex flex-col relative z-10">
          <Navbar />
          <main className="flex-1 pt-16 md:pt-20 relative">
            <div className="relative z-10">
              <Suspense
                fallback={
                  <div className="min-h-[60vh] bg-transparent" aria-label="Loading page" />
                }
              >
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/security-tools" element={<SecurityTools />} />
                  <Route path="/development" element={<Development />} />
                  <Route path="/seo" element={<SEO />} />
                  <Route path="/automation" element={<Automation />} />
                  <Route path="/automation/whatsapp" element={<WhatsAppAutomation />} />
                  <Route path="/marketing" element={<Marketing />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/pricing" element={<Pricing />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/blog" element={<Blog />} />
                  <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="/mentorship" element={<Mentorship />} />
                  <Route path="/blockchain" element={<Blockchain />} />
                  <Route path="/blockchain-enterprise" element={<EnterpriseBlockchain />} />
                  <Route path="/verify/:id" element={<VerifyDocument />} />
                  <Route path="/learning-requests" element={<LearningRequests />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                  <Route path="/wallet" element={<Wallet />} />
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/org-dashboard" element={<OrgDashboard />} />
                  <Route path="/forensic-whitepaper" element={<ForensicWhitepaper />} />
                  <Route path="/founder/om-uikey" element={<FounderOmUikey />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </div>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
