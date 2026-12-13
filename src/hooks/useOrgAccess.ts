import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface VerifiedOrganization {
  id: string;
  user_id: string;
  org_name: string;
  org_type: string;
  pricing_tier: string;
  price_per_document: number;
  domain?: string;
  registration_number?: string;
  contact_email?: string;
  api_key_prefix: string;
  status: string;
  onchain_profile_tx?: string;
  onchain_profile_block?: number | null;
  onchain_explorer_url?: string;
  relayer_address?: string;
  created_at: string;
}

export function useOrgAccess() {
  const [hasOrgAccess, setHasOrgAccess] = useState(false);
  const [verifiedOrg, setVerifiedOrg] = useState<VerifiedOrganization | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkOrgAccess = useCallback(async () => {
    setLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setUserId(null);
        setVerifiedOrg(null);
        setIsAdmin(false);
        setHasOrgAccess(false);
        return;
      }

      setUserId(user.id);

      const [{ data: orgRow }, { data: adminFlag }] = await Promise.all([
        supabase
          .from("trust_organizations" as any)
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "verified")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.rpc("has_role", {
          _user_id: user.id,
          _role: "admin",
        }),
      ]);

      const org = (orgRow as unknown as VerifiedOrganization | null) ?? null;
      const admin = adminFlag === true;

      setVerifiedOrg(org);
      setIsAdmin(admin);
      setHasOrgAccess(!!org || admin);
    } catch (err) {
      console.error("Error checking organization access:", err);
      setVerifiedOrg(null);
      setIsAdmin(false);
      setHasOrgAccess(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkOrgAccess();
  }, [checkOrgAccess]);

  return {
    hasOrgAccess,
    verifiedOrg,
    isAdmin,
    userId,
    loading,
    refresh: checkOrgAccess,
  };
}
