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
    <nav className="fixed top-0 left-0 right-0 z-50 bg-[#D8E2EB]/92 backdrop-blur-xl border-b border-[#134371]/18">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 md:h-[72px]">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-[6px] overflow-hidden flex items-center justify-center">
              <img
                src="/growhaz-logo.webp"
                alt="GROWHAZ Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-xl font-black tracking-wide uppercase text-[#134371]">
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
                    "relative px-3.5 py-2 text-[13px] font-bold uppercase tracking-wide transition-colors",
                    active
                      ? "text-[#134371]"
                      : "text-[#2B4563] hover:text-[#134371]"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute left-3.5 right-3.5 bottom-0.5 h-[2.5px] transition-all duration-200",
                      active
                        ? "bg-[#DB0D75] opacity-100"
                        : "bg-[#134371] opacity-0 hover:opacity-40"
                    )}
                  />
                </Link>
              );
            })}
          </div>

          {/* CTA Buttons */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {user && (
              <>
                <Link to="/wallet">
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Coins className="w-4 h-4 text-[#DB0D75]" />
                    <span className="font-bold">{coinBalance}</span>
                  </Button>
                </Link>
                {hasOrgAccess && (
                  <Link to="/org-dashboard">
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <Building2 className="w-4 h-4 text-[#DB0D75]" />
                      Org
                    </Button>
                  </Link>
                )}
                {isAdmin && (
                  <Link to="/admin">
                    <Button variant="outline" size="icon" className="h-9 w-9" title="Admin Dashboard">
                      <ShieldCheck className="w-4 h-4" />
                    </Button>
                  </Link>
                )}
              </>
            )}
            {user ? (
              <Link to="/profile">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <User className="w-4 h-4" />
                  Profile
                </Button>
              </Link>
            ) : (
              <Link to="/auth">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
            )}
            <Link to="/contact">
              <Button variant="hero" size="sm">
                Contact Us
              </Button>
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="lg:hidden relative p-2 rounded-[6px] border-[1.5px] border-[#134371]/25 text-[#134371] hover:border-[#134371] hover:bg-[#134371]/5 transition-colors"
              aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={isOpen}
              aria-controls="mobile-navigation"
          >
            {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {!isOpen && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#DB0D75] ring-2 ring-[#D8E2EB]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div id="mobile-navigation" className="lg:hidden bg-white border-b-2 border-[#134371]/20 shadow-lg">
          <div className="container mx-auto px-4 py-4 space-y-1">
            {navItems.map((item) => {
              const active = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center justify-between px-4 py-3 text-sm font-bold uppercase tracking-wide rounded-[6px] transition-colors",
                    active
                      ? "text-[#134371] bg-[#F4F7FA] border-l-[3px] border-[#DB0D75]"
                      : "text-[#2B4563] hover:text-[#134371] hover:bg-[#F4F7FA]"
                  )}
                >
                  <span>{item.label}</span>
                  {active && <span className="w-2 h-2 rounded-full bg-[#DB0D75]" />}
                </Link>
              );
            })}
            <div className="pt-4 mt-2 border-t border-[#134371]/15 space-y-2.5">
              {user && (
                <>
                  <Link to="/wallet" onClick={() => setIsOpen(false)} className="block">
                    <Button variant="outline" size="lg" className="w-full gap-2">
                      <Coins className="w-4 h-4 text-[#DB0D75]" />
                      <span className="font-semibold">{coinBalance} Coins</span>
                    </Button>
                  </Link>
                  {hasOrgAccess && (
                    <Link to="/org-dashboard" onClick={() => setIsOpen(false)} className="block">
                      <Button variant="outline" size="lg" className="w-full gap-2">
                        <Building2 className="w-4 h-4 text-[#DB0D75]" />
                        Organization Dashboard
                      </Button>
                    </Link>
                  )}
                  {isAdmin && (
                    <Link to="/admin" onClick={() => setIsOpen(false)} className="block">
                      <Button variant="outline" size="lg" className="w-full gap-2">
                        <ShieldCheck className="w-4 h-4" />
                        Admin Dashboard
                      </Button>
                    </Link>
                  )}
                </>
              )}
              {user ? (
                <Link to="/profile" onClick={() => setIsOpen(false)} className="block">
                  <Button variant="outline" size="lg" className="w-full gap-2">
                    <User className="w-4 h-4" />
                    My Profile
                  </Button>
                </Link>
              ) : (
                <Link to="/auth" onClick={() => setIsOpen(false)} className="block">
                  <Button variant="outline" size="lg" className="w-full">
                    Sign In
                  </Button>
                </Link>
              )}
              <Link to="/contact" onClick={() => setIsOpen(false)} className="block">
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
