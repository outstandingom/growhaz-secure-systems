import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, User, Coins, ShieldCheck, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { User as SupabaseUser } from "@supabase/supabase-js";

const navItems = [
  { label: "Security Tools", href: "/security-tools" },
  { label: "Blockchain", href: "/blockchain" },
  { label: "Automation", href: "/automation" },
  { label: "Learn & Mentorship", href: "/mentorship" },
  { label: "Blog", href: "/blog" },
  { label: "Pricing", href: "/pricing" },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasOrgAccess, setHasOrgAccess] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let accountLookupTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleAccountLookups = (userId: string) => {
      if (accountLookupTimer) clearTimeout(accountLookupTimer);
      // Let the public page render before sending authenticated dashboard requests.
      accountLookupTimer = setTimeout(() => {
        fetchCoinBalance(userId);
        checkAdminStatus(userId);
        checkOrgAccessStatus(userId);
      }, 1500);
    };

    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          scheduleAccountLookups(session.user.id);
        } else {
          if (accountLookupTimer) clearTimeout(accountLookupTimer);
          setCoinBalance(0);
          setIsAdmin(false);
          setHasOrgAccess(false);
        }
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        scheduleAccountLookups(session.user.id);
      }
    });

    return () => {
      if (accountLookupTimer) clearTimeout(accountLookupTimer);
      subscription.unsubscribe();
    };
  }, []);

  const fetchCoinBalance = async (userId: string) => {
    const { data } = await supabase
      .from('coin_balances')
      .select('balance')
      .eq('user_id', userId)
      .single();
    
    setCoinBalance(data?.balance || 0);
  };

  const checkAdminStatus = async (userId: string) => {
    const { data } = await supabase.rpc('has_role', {
      _user_id: userId,
      _role: 'admin'
    });
    setIsAdmin(data === true);
  };

  const checkOrgAccessStatus = async (userId: string) => {
    const { data } = await supabase
      .from('trust_organizations' as any)
      .select('id')
      .eq('user_id', userId)
      .eq('status', 'verified')
      .limit(1)
      .maybeSingle();
    setHasOrgAccess(!!data);
  };

  // Subscribe to balance changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('navbar_balance')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'coin_balances', filter: `user_id=eq.${user.id}` },
        (payload: any) => {
          if (payload.new?.balance !== undefined) {
            setCoinBalance(payload.new.balance);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#D8E2EB]/90 backdrop-blur-xl border-b border-[#134371]/15 shadow-[0_2px_12px_rgba(19,67,113,0.06)]">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#134371]/20 bg-white shadow-sm">
              <img
                src="/favicon.png"
                alt="GROWHAZ Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-[#134371]">
              GROW<span className="text-[#DB0D75]">HAZ</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const active = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "relative px-4 py-2 text-sm font-semibold rounded-lg transition-colors",
                    active
                      ? "text-[#134371] bg-white/85 shadow-sm"
                      : "text-[#134371]/80 hover:text-[#134371] hover:bg-white/50"
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-4 right-4 bottom-0.5 h-[2px] rounded-full bg-[#DB0D75]" />
                  )}
                </Link>
              );
            })}
          </div>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {user && (
              <>
                <Link to="/wallet">
                  <Button variant="outline" size="default" className="gap-2 bg-white/80">
                    <Coins className="w-4 h-4 text-[#DB0D75]" />
                    <span className="font-semibold">{coinBalance}</span>
                  </Button>
                </Link>
                {hasOrgAccess && (
                  <Link to="/org-dashboard">
                    <Button variant="outline" size="default" className="gap-1.5 bg-white/80">
                      <Building2 className="w-4 h-4 text-[#DB0D75]" />
                      Org Dashboard
                    </Button>
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin">
                    <Button variant="ghost" size="icon" title="Admin Dashboard">
                      <ShieldCheck className="w-5 h-5 text-[#134371]" />
                    </Button>
                  </Link>
                )}
              </>
            )}
            {user ? (
              <Link to="/profile">
                <Button variant="outline" size="default" className="gap-2 bg-white/80">
                  <User className="w-4 h-4" />
                  Profile
                </Button>
              </Link>
            ) : (
              <Link to="/auth">
                <Button variant="outline" size="default" className="bg-white/80">
                  Sign In
                </Button>
              </Link>
            )}
            <Link to="/contact">
              <Button variant="hero" size="default">
                Contact Us
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden relative p-2 rounded-lg text-[#134371] hover:bg-white/60 transition-colors"
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            {!isOpen && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DB0D75]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div id="mobile-navigation" className="lg:hidden bg-[#F4F7FA] border-b border-[#134371]/15 shadow-lg">
          <div className="container mx-auto px-4 py-4 space-y-1.5">
            {navItems.map((item) => {
              const active = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center justify-between px-4 py-3 text-sm font-semibold rounded-lg transition-colors",
                    active
                      ? "text-[#134371] bg-white border border-[#134371]/15 shadow-sm"
                      : "text-[#2B4563] hover:text-[#134371] hover:bg-white/70"
                  )}
                >
                  <span>{item.label}</span>
                  {active && <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />}
                </Link>
              );
            })}
            <div className="pt-4 border-t border-[#134371]/15 space-y-2">
              {user && (
                <>
                  <Link to="/wallet" onClick={() => setIsOpen(false)}>
                    <Button variant="outline" size="lg" className="w-full gap-2 bg-white">
                      <Coins className="w-4 h-4 text-[#DB0D75]" />
                      <span className="font-semibold">{coinBalance} Coins</span>
                    </Button>
                  </Link>
                  {hasOrgAccess && (
                    <Link to="/org-dashboard" onClick={() => setIsOpen(false)}>
                      <Button variant="outline" size="lg" className="w-full gap-2 bg-white">
                        <Building2 className="w-4 h-4 text-[#DB0D75]" />
                        Organization Dashboard
                      </Button>
                    </Link>
                  )}
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setIsOpen(false)}>
                      <Button variant="outline" size="lg" className="w-full gap-2 bg-white">
                        <ShieldCheck className="w-4 h-4 text-[#134371]" />
                        Admin Dashboard
                      </Button>
                    </Link>
                  )}
                </>
              )}
              {user ? (
                <Link to="/profile" onClick={() => setIsOpen(false)}>
                  <Button variant="outline" size="lg" className="w-full gap-2 bg-white">
                    <User className="w-4 h-4" />
                    My Profile
                  </Button>
                </Link>
              ) : (
                <Link to="/auth" onClick={() => setIsOpen(false)}>
                  <Button variant="outline" size="lg" className="w-full bg-white">
                    Sign In
                  </Button>
                </Link>
              )}
              <Link to="/contact" onClick={() => setIsOpen(false)}>
                <Button variant="hero" size="lg" className="w-full">
                  Contact Us
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
