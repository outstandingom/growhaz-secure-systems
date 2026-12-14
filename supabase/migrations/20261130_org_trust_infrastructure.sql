-- ============================================================================
-- Growhaz Digital Trust Infrastructure: Multi-Organization Registration,
-- API Keys, Gasless On-Chain Profiles & Verification Step Timelines
-- ============================================================================

-- 1. Registered Organizations (Companies, Colleges, Universities, Institutions)
CREATE TABLE IF NOT EXISTS public.trust_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    org_name TEXT NOT NULL,
    org_type TEXT NOT NULL DEFAULT 'company',
    domain TEXT DEFAULT '',
    registration_number TEXT DEFAULT '',
    contact_email TEXT DEFAULT '',
    api_key_hash TEXT NOT NULL,
    api_key_prefix TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_review'
        CHECK (status IN ('pending_review', 'verified', 'suspended', 'rejected')),
    onchain_profile_tx TEXT DEFAULT '',
    onchain_profile_block BIGINT,
    onchain_explorer_url TEXT DEFAULT '',
    relayer_address TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trust_orgs_user ON public.trust_organizations(user_id);
CREATE INDEX IF NOT EXISTS idx_trust_orgs_key_hash ON public.trust_organizations(api_key_hash);

ALTER TABLE public.trust_organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own trust organizations" ON public.trust_organizations;
CREATE POLICY "Users can view own trust organizations"
    ON public.trust_organizations FOR SELECT
    USING (auth.uid() = user_id);

-- Direct client INSERT/UPDATE/DELETE disabled: registrations & status changes must use Edge Functions or admin RPC.
DROP POLICY IF EXISTS "Users can insert own trust organizations" ON public.trust_organizations;
REVOKE INSERT, UPDATE, DELETE ON public.trust_organizations FROM authenticated, anon;

-- 2. Extend verified_documents with organization & verification metadata
ALTER TABLE public.verified_documents
    ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES public.trust_organizations(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS verified_by TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS last_updated TIMESTAMPTZ DEFAULT now();

-- 3. Step-by-Step Process & Verification Timeline (Publicly cross-checkable)
CREATE TABLE IF NOT EXISTS public.trust_verification_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES public.verified_documents(id) ON DELETE CASCADE,
    org_id UUID REFERENCES public.trust_organizations(id) ON DELETE SET NULL,
    step_order INTEGER NOT NULL DEFAULT 1,
    step_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'completed',
    verified_by TEXT NOT NULL DEFAULT 'Growhaz Trust Relayer',
    notes TEXT DEFAULT '',
    tx_hash TEXT DEFAULT '',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trust_steps_doc ON public.trust_verification_steps(document_id, step_order);

ALTER TABLE public.trust_verification_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read verification steps" ON public.trust_verification_steps;
CREATE POLICY "Public can read verification steps"
    ON public.trust_verification_steps FOR SELECT
    USING (true);
