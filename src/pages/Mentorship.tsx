import { useState, useEffect } from "react";
import { Seo } from "@/components/Seo";
import { Layout } from "@/components/layout/Layout";
import { LearningRequestForm } from "@/components/mentorship/LearningRequestForm";
import { LearningRequestsList } from "@/components/mentorship/LearningRequestsList";
import { MySessions } from "@/components/mentorship/MySessions";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Shield, 
  Lock, 
  Brain, 
  TrendingUp, 
  Code, 
  Zap, 
  Terminal,
  CheckCircle2,
  Star,
  Clock,
  Video,
  Calendar,
  Award,
  Users,
  ArrowRight,
  Linkedin,
  BookOpen,
  MessageSquare,
  HelpCircle,
  Coins,
  XCircle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { Link, useSearchParams } from "react-router-dom";
import { Headphones, Sparkles } from "lucide-react";
import { useSpendCoins } from "@/hooks/useSpendCoins";
import { useToast } from "@/hooks/use-toast";

interface MentorshipTopic {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string;
}

interface Mentor {
  id: string;
  user_id?: string;
  name: string;
  title: string;
  bio: string;
  avatar_url: string | null;
  expertise: string[];
  experience_years: number;
  hourly_rate: number;
  is_verified: boolean;
  linkedin_url: string | null;
  calendly_url: string | null;
  _isCommunity?: boolean;
  _profileId?: string;
}


const iconMap: Record<string, React.ElementType> = {
  Shield, Lock, Brain, TrendingUp, Code, Zap, Terminal
};

const SERVICE_FILTERS = [
  {
    id: "all",
    label: "All Services",
    subtitle: "Browse every verified mentor & consultant",
    keywords: [] as string[],
  },
  {
    id: "whatsapp-automation",
    label: "WhatsApp & Meta Setup",
    subtitle: "Cloud API, webhooks, DNA CRM & bot setup",
    keywords: ["whatsapp", "meta", "automation", "bot", "crm", "webhook", "api"],
  },
  {
    id: "ai-automation",
    label: "AI & Workflow Automation",
    subtitle: "AI agents, LLM workflows & custom scripts",
    keywords: ["ai", "automation", "workflow", "agent", "llm", "python", "rag"],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity & Audits",
    subtitle: "VAPT, pentesting, SQLi/XSS & app security",
    keywords: ["security", "cyber", "pentest", "audit", "vapt", "hacking", "soc"],
  },
  {
    id: "web-app-dev",
    label: "Web & App Development",
    subtitle: "React, Next.js, Android/iOS & backend APIs",
    keywords: ["web", "react", "app", "mobile", "android", "ios", "fullstack", "node"],
  },
  {
    id: "blockchain",
    label: "Blockchain & Web3",
    subtitle: "Smart contracts & document verification",
    keywords: ["blockchain", "web3", "smart contract", "solidity", "ethereum"],
  },
];

export default function Mentorship() {
  const [searchParams] = useSearchParams();
  const initialService =
    searchParams.get("service") ||
    (searchParams.get("topic") === "meta-whatsapp-setup" ? "whatsapp-automation" : "all");
  const isMetaSetupTopic = initialService === "whatsapp-automation";
  const [topics, setTopics] = useState<MentorshipTopic[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [selectedService, setSelectedService] = useState<string>(initialService);
  const [assistanceMode, setAssistanceMode] = useState<"all" | "setup" | "learning">("all");
  const [loading, setLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [bookingMentorId, setBookingMentorId] = useState<string | null>(null);
  const { spendCoins, balance } = useSpendCoins();
  const { toast } = useToast();

  const handleBookWithCoins = async (mentor: Mentor) => {
    setBookingMentorId(mentor.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: "Sign In Required", description: "Please sign in before booking a mentor.", variant: "destructive" });
        return;
      }

      const topicId = selectedTopic
        ? topics.find((topic) => topic.slug === selectedTopic)?.id
        : topics[0]?.id;

      if (!topicId) {
        toast({ title: "Booking Error", description: "No mentorship topics available. Please try again later.", variant: "destructive" });
        return;
      }

      const success = await spendCoins(mentor.hourly_rate, `Mentorship session with ${mentor.name}`);
      if (!success) return;

      const { error } = await supabase.from("mentorship_bookings").insert({
        user_id: user.id,
        mentor_id: mentor.id,
        topic_id: topicId,
        scheduled_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        total_price: mentor.hourly_rate,
        status: "pending",
        notes: `Booked via coin payment (${mentor.hourly_rate} coins)`,
      });

      if (error) {
        console.error("Booking error:", error);

        const { error: refundError } = await supabase.rpc("update_coin_balance", {
          p_user_id: user.id,
          p_amount: mentor.hourly_rate,
          p_type: "refund" as any,
          p_description: `Refund: failed mentorship booking with ${mentor.name}`,
        });

        toast({
          title: "Booking Error",
          description: refundError
            ? "Booking failed and the automatic refund also needs attention. Please contact support."
            : "Booking failed, and your coins were refunded automatically.",
          variant: "destructive",
        });

        return;
      }

      toast({
        title: "Booking Request Sent!",
        description: `Your request has been sent to ${mentor.name}. Check 'My Bookings' for updates.`,
      });
      setRefreshKey((k) => k + 1);
    } catch (error: any) {
      console.error("Booking error:", error);
      toast({ title: "Booking Error", description: error.message || "An error occurred while booking", variant: "destructive" });
    } finally {
      setBookingMentorId(null);
    }
  };

  const [communityMentors, setCommunityMentors] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, [refreshKey]);

  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    setIsLoggedIn(!!user);

    const [topicsRes, mentorsRes, communityRes] = await Promise.all([
      supabase.from("mentorship_topics").select("*").eq("is_active", true),
      supabase.from("mentors").select("*").eq("is_active", true),
      supabase
        .from("profiles")
        .select("*")
        .eq("is_available_as_mentor", true)
        .eq("mentor_approved", true)
    ]);

    if (topicsRes.data) setTopics(topicsRes.data);
    if (mentorsRes.data) setMentors(mentorsRes.data);
    if (communityRes.data) setCommunityMentors(communityRes.data);


    setLoading(false);
  };


  // Combine official mentors + community mentors (avoid duplicates by name)
  const officialMentorNames = new Set(mentors.map(m => m.name.toLowerCase()));
  const allMentors = [
    ...mentors,
    ...communityMentors
      .filter(p => !officialMentorNames.has(p.full_name?.toLowerCase()))
      .map(p => ({
        id: p.user_id,
        user_id: p.user_id,
        name: p.full_name,
        title: p.bio?.substring(0, 80) || 'Community Mentor',
        bio: p.bio || 'Available for mentorship sessions',
        avatar_url: null,
        expertise: p.skills || [],
        experience_years: p.experience_years || 0,
        hourly_rate: p.hourly_rate || 0,
        is_verified: false,
        linkedin_url: p.linkedin_url,
        calendly_url: null,
        _isCommunity: true,
        _profileId: p.user_id,
      }))
  ];

  const activeServiceObj = SERVICE_FILTERS.find((s) => s.id === selectedService);

  const filteredMentors = allMentors.filter((m) => {
    const haystack = `${m.title || ""} ${m.bio || ""} ${(m.expertise || []).join(" ")}`.toLowerCase();
    const matchesTopic = selectedTopic
      ? (m.expertise || []).some((e: string) => e.toLowerCase().includes(selectedTopic.toLowerCase()))
      : true;
    const matchesService =
      selectedService !== "all" && activeServiceObj && activeServiceObj.keywords.length > 0
        ? activeServiceObj.keywords.some((kw) => haystack.includes(kw))
        : true;
    return matchesTopic && matchesService;
  });

  return (
    <Layout>
      <Seo
        title={"Cybersecurity Mentorship — GrowHaz"}
        description={"Book verified cybersecurity mentors on GrowHaz with escrow-protected payments and real-time chat sessions."}
        path="/mentorship"
      />
      {/* Hero Section */}
      <section className="section-container py-6 sm:py-10 lg:py-16">
        <div className="flex flex-col max-w-2xl lg:max-w-[48%] mx-auto lg:mx-0 text-center lg:text-left">
          <div className="order-1">
            <Badge variant="outline" className="mb-3 lg:mb-4 px-4 py-1.5 text-xs font-medium uppercase tracking-wider">
              Learn &amp; Mentorship
            </Badge>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-3 lg:mb-6">
              Learn Real Skills from <span className="text-gradient">Real People</span>
            </h1>
            <p className="text-sm sm:text-base md:text-lg lg:text-xl text-muted-foreground max-w-3xl mx-auto lg:mx-0 mb-5 lg:mb-8">
              Book 1-on-1 sessions with verified professionals or post what you want to learn 
              and get matched with skilled mentors and students in our community.
            </p>
          </div>
          
          {/* Value Props — moved below quick actions & animation on mobile */}
          <div className="order-4 lg:order-2 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 gap-2.5 sm:gap-3 lg:gap-4 mt-2 lg:mt-0 mb-0 lg:mb-8">
            {[
              { icon: Video, label: "Live 1-on-1 Sessions" },
              { icon: Award, label: "Verified Professionals" },
              { icon: HelpCircle, label: "Post Learning Requests" },
              { icon: Users, label: "Community Mentors" }
            ].map((item, idx) => (
              <div key={idx} className="flex flex-col items-center gap-1.5 lg:gap-2 p-2.5 sm:p-3 lg:p-4 rounded-xl bg-white/95 border border-border">
                <item.icon className="w-5 h-5 lg:w-6 lg:h-6 text-primary" />
                <span className="text-xs sm:text-sm font-medium leading-tight">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="order-2 lg:order-3 flex flex-col sm:flex-row gap-3 lg:gap-4 mb-2 lg:mb-0 justify-center lg:justify-start">
            <LearningRequestForm onSuccess={() => setRefreshKey((k) => k + 1)} />
            <Button variant="outline" size="lg" onClick={() => {
              document.getElementById('mentors-section')?.scrollIntoView({ behavior: 'smooth' });
            }} className="gap-2">
              <Users className="w-5 h-5" />
              Browse Professional Mentors
            </Button>
          </div>

          {/* Shared Mobile Visual Slot — real Flat World Map & Meet flow resizes here on <1024px */}
          <div
            data-mobile-hero-slot
            className="order-3 lg:hidden h-[235px] sm:h-[280px] w-full pointer-events-none"
            aria-hidden="true"
          />
        </div>
      </section>

      {/* Main Tabs Section */}
      <section className="section-container bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div
            className={cn(
              "mb-8 rounded-2xl border p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all",
              isMetaSetupTopic
                ? "border-emerald-500 bg-emerald-950/30 shadow-lg shadow-emerald-500/10 ring-2 ring-emerald-500/40"
                : "border-indigo-500/30 bg-white/95"
            )}
          >
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-emerald-600 text-white">
                  <Sparkles className="w-3.5 h-3.5 mr-1" />
                  Hire a Mentor or Setup Consultant
                </Badge>
                <Badge variant="outline" className="border-indigo-500/40 text-[#134371]">
                  1-on-1 Learning &amp; Live Setup Assistance
                </Badge>
              </div>
              <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                <Headphones className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>Choose a Mentor Based on Your Service or Learning Goal</span>
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                This section is dedicated exclusively to 1-on-1 mentorship, consulting, and
                learning. Hire a specialist to assist you with setting up your automation live
                (Meta Cloud API, webhooks, AI workflows) or book a personalized learning session.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <LearningRequestForm onSuccess={() => setRefreshKey((k) => k + 1)} />
              <Button
                variant={assistanceMode === "setup" ? "default" : "outline"}
                onClick={() => {
                  setAssistanceMode(assistanceMode === "setup" ? "all" : "setup");
                  setSelectedService("whatsapp-automation");
                  document.getElementById("mentors-section")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Hire for Automation Setup
              </Button>
              <Button
                variant={assistanceMode === "learning" ? "default" : "secondary"}
                onClick={() => {
                  setAssistanceMode(assistanceMode === "learning" ? "all" : "learning");
                  document.getElementById("mentors-section")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Book 1-on-1 Learning
              </Button>
            </div>
          </div>

          <Tabs defaultValue="mentors" className="w-full">
            <TabsList className="mx-auto mb-8 grid h-auto w-full grid-cols-2 gap-2 rounded-xl bg-muted/60 p-2 sm:grid-cols-3 lg:max-w-2xl">
              <TabsTrigger value="mentors" className="gap-1 whitespace-normal px-3 py-2 text-xs leading-tight sm:text-sm">
                <Users className="w-4 h-4 hidden sm:block" />
                Mentors
              </TabsTrigger>
              <TabsTrigger value="requests" className="gap-1 whitespace-normal px-3 py-2 text-xs leading-tight sm:text-sm">
                <BookOpen className="w-4 h-4 hidden sm:block" />
                Requests
              </TabsTrigger>
              <TabsTrigger value="my-bookings" className="gap-1 whitespace-normal px-3 py-2 text-xs leading-tight sm:text-sm">
                <Calendar className="w-4 h-4 hidden sm:block" />
                My Sessions
              </TabsTrigger>
            </TabsList>

            {/* Mentors Tab */}
            <TabsContent value="mentors" id="mentors-section">
              {/* Service-Based Mentor / Consultant Selector */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-1 text-center">Select Mentor by Service</h3>
                <p className="text-xs sm:text-sm text-muted-foreground text-center mb-4">
                  Pick the service you need setup assistance or 1-on-1 learning for
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-6">
                  {SERVICE_FILTERS.map((svc) => {
                    const active = selectedService === svc.id;
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => setSelectedService(svc.id)}
                        className={cn(
                          "p-4 rounded-xl text-left transition-all border",
                          active
                            ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                            : "bg-card hover:bg-secondary border-border hover:border-primary/50"
                        )}
                      >
                        <div className="font-semibold text-sm">{svc.label}</div>
                        <div
                          className={cn(
                            "text-xs mt-1",
                            active ? "text-primary-foreground/85" : "text-muted-foreground"
                          )}
                        >
                          {svc.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topics Filter */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold mb-4 text-center">Filter by Learning Path</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {topics.map((topic) => {
                    const IconComponent = iconMap[topic.icon] || Code;
                    const isSelected = selectedTopic === topic.slug;
                    
                    return (
                      <button
                        key={topic.id}
                        onClick={() => setSelectedTopic(isSelected ? null : topic.slug)}
                        className={cn(
                          "p-4 rounded-xl text-left transition-all duration-300 border",
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-lg shadow-primary/25"
                            : "bg-card hover:bg-secondary border-border hover:border-primary/50"
                        )}
                      >
                        <IconComponent className={cn(
                          "w-6 h-6 mb-2",
                          isSelected ? "text-primary-foreground" : "text-primary"
                        )} />
                        <h4 className="font-medium text-sm">{topic.name}</h4>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Mentors Grid */}
            <div className="text-center mb-6">
                <h2 className="text-2xl font-bold">
                  {selectedService !== "all"
                    ? `${activeServiceObj?.label} Mentors`
                    : selectedTopic
                    ? `${topics.find((t) => t.slug === selectedTopic)?.name} Mentors`
                    : "All Mentors & Consultants"}
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Verified professionals with real-world industry experience
                </p>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              ) : filteredMentors.length === 0 ? (
                <Card className="text-center py-12">
                  <CardContent>
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Mentors Available Yet</h3>
                    <p className="text-muted-foreground mb-4">
                      We're onboarding verified professionals. Check back soon or post a learning request!
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSelectedTopic(null);
                          setSelectedService("all");
                        }}
                      >
                        View All Mentors &amp; Services
                      </Button>
                      <LearningRequestForm onSuccess={() => setRefreshKey((k) => k + 1)} />
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMentors.map((mentor) => (
                    <Card key={mentor.id} className="overflow-hidden group hover:shadow-xl transition-shadow">
                      <CardHeader className="pb-4">
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-2xl font-bold text-primary overflow-hidden">
                            {mentor.avatar_url ? (
                              <img src={mentor.avatar_url} alt={mentor.name} className="w-full h-full object-cover" />
                            ) : (
                              mentor.name.charAt(0)
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <CardTitle className="text-lg">{mentor.name}</CardTitle>
                              {mentor.is_verified && (
                                <CheckCircle2 className="w-5 h-5 text-primary fill-primary/20" />
                              )}
                            </div>
                            <CardDescription>{mentor.title}</CardDescription>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="secondary" className="text-xs">
                                {mentor.experience_years}+ years
                              </Badge>
                              {mentor.linkedin_url && (
                                <a 
                                  href={mentor.linkedin_url} 
                                  target="_blank" 
                                  rel="noopener noreferrer"
                                  className="text-muted-foreground hover:text-primary"
                                >
                                  <Linkedin className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-3">
                          {mentor.bio}
                        </p>
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {mentor.expertise.slice(0, 4).map((skill) => (
                            <Badge key={skill} variant="outline" className="text-xs">
                              {skill}
                            </Badge>
                          ))}
                        </div>
                        <div className="flex items-center justify-between pt-4 border-t border-border">
                          <div>
                            <div className="flex items-center gap-1">
                              <Coins className="w-4 h-4 text-primary" />
                              <span className="text-2xl font-bold text-primary">{mentor.hourly_rate}</span>
                            </div>
                            <span className="text-xs text-muted-foreground">coins/hour</span>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              className="gap-1"
                              onClick={() => handleBookWithCoins(mentor)}
                              disabled={bookingMentorId === mentor.id || (balance ? balance.balance < mentor.hourly_rate : true)}
                            >
                              <Coins className="w-3 h-3" />
                              {bookingMentorId === mentor.id ? "Booking..." : "Book"}
                            </Button>
                            {mentor.calendly_url && (
                              <a href={mentor.calendly_url} target="_blank" rel="noopener noreferrer">
                                <Button variant="outline" size="sm" className="gap-1">
                                  <Calendar className="w-3 h-3" />
                                  Calendly
                                </Button>
                              </a>
                            )}
                          </div>
                        </div>
                        {balance && balance.balance < mentor.hourly_rate && (
                          <p className="text-xs text-destructive mt-2">
                            Insufficient balance — <Link to="/wallet" className="underline">Buy Coins</Link>
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* Browse Requests Tab */}
            <TabsContent value="requests">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold">Learning Requests</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Help others learn by offering your expertise
                </p>
              </div>
              <LearningRequestsList key={refreshKey} />
            </TabsContent>

            {/* My Sessions Tab (unified) */}
            <TabsContent value="my-bookings">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold">My Sessions</h2>
                <p className="text-muted-foreground text-sm mt-1">
                  All your bookings, requests, and offers in one place
                </p>
              </div>
              <MySessions />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* How It Works */}
      <section className="section-container">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground">Two ways to learn - choose what suits you best</p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Option 1: Book a Mentor */}
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Users className="w-6 h-6 text-primary" />
                Book a Professional Mentor
              </h3>
              <div className="space-y-4">
                {[
                  { step: 1, title: "Choose Topic", desc: "Select the skill you want to learn" },
                  { step: 2, title: "Pick a Mentor", desc: "Browse verified professionals" },
                  { step: 3, title: "Book & Pay", desc: "Select time slot and complete payment" },
                  { step: 4, title: "Learn Live", desc: "Join via Google Meet or Zoom" }
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="font-semibold">{item.title}</h4>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Option 2: Post a Request */}
            <Card className="p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-primary" />
                Post a Learning Request
              </h3>
              <div className="space-y-4">
                {[
                  { step: 1, title: "Describe Your Need", desc: "What do you want to learn or get help with?" },
                  { step: 2, title: "Add Skills & Budget", desc: "Specify technologies and your budget range" },
                  { step: 3, title: "Get Responses", desc: "Community mentors will offer to help" },
                  { step: 4, title: "Choose & Connect", desc: "Pick the best match and start learning" }
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center shrink-0">
                      {item.step}
                    </div>
                    <div>
                      <h4 className="font-semibold">{item.title}</h4>
                      <p className="text-sm text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="section-container bg-muted/30">
        <div className="max-w-4xl mx-auto">
          <Card className="bg-background border-dashed">
            <CardContent className="p-6">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <Star className="w-5 h-5 text-primary" />
                Important Disclaimer
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Our mentorship program provides skill-based learning through 1-on-1 sessions with verified professionals 
                and community members. Learning outcomes depend on individual effort, dedication, and practice. This is 
                not a job guarantee or certification program. Mentors share practical knowledge from their real-world 
                experience to help you build skills and confidence in your chosen field.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CTA Section */}
      <section className="section-container">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Start Learning?</h2>
          <p className="text-muted-foreground mb-8">
            Join hundreds of learners who are building real skills with expert mentors
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <LearningRequestForm onSuccess={() => setRefreshKey((k) => k + 1)} />
            <Button size="lg" variant="outline" asChild>
              <Link to="/contact" className="gap-2">
                Become a Mentor <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </Layout>
  );
}
