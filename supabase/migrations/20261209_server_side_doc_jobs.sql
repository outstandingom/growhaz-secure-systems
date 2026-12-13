BEGIN;

-- ============================================================================
-- 1. Multi-Organization Trust Table (separate from existing `organizations`)
--    Pricing tiers:
--      - partner_org     (coaching institutes / colleges) = 59 coins
--      - partner_company (collaborating companies)        = 69 coins
--      - standard        (normal users)                   = 99 coins
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.trust_organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    org_name TEXT NOT NULL,
    org_type TEXT NOT NULL DEFAULT 'company',
    pricing_tier TEXT NOT NULL DEFAULT 'partner_org'
        CHECK (pricing_tier IN ('partner_org', 'partner_company', 'standard')),
    price_per_document INTEGER NOT NULL DEFAULT 59
        CHECK (price_per_document >= 0),
    domain TEXT DEFAULT '',
    registration_number TEXT DEFAULT '',
    contact_email TEXT DEFAULT '',
    api_key_hash TEXT NOT NULL,
    api_key_prefix TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_review'
        CHECK (status IN ('pending_review', 'verified', 'suspended')),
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

DROP POLICY IF EXISTS "Users can insert own trust organizations" ON public.trust_organizations;
CREATE POLICY "Users can insert own trust organizations"
    ON public.trust_organizations FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- 2. Safely extend existing `verified_documents` table
-- ============================================================================
ALTER TABLE public.verified_documents
    ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES public.trust_organizations(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS verified_by TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS last_updated TIMESTAMPTZ DEFAULT now(),
    ADD COLUMN IF NOT EXISTS normalized_text TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS critical_fields JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS chunk_hashes JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS verification_score NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS score_breakdown JSONB DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS revoke_reason TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_verified_docs_org ON public.verified_documents(org_id);
CREATE INDEX IF NOT EXISTS idx_verified_docs_merkle ON public.verified_documents(merkle_root);

-- ============================================================================
-- 3. Auditable Step-by-Step Verification Timeline
-- ============================================================================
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

CREATE INDEX IF NOT EXISTS idx_trust_steps_doc
    ON public.trust_verification_steps(document_id, step_order);

ALTER TABLE public.trust_verification_steps ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read verification steps" ON public.trust_verification_steps;
CREATE POLICY "Public can read verification steps"
    ON public.trust_verification_steps FOR SELECT
    USING (true);

-- ============================================================================
-- 4. Server-Side Document Jobs (GitHub Actions Worker Queue)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.document_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    org_id UUID REFERENCES public.trust_organizations(id) ON DELETE SET NULL,
    mode TEXT NOT NULL CHECK (mode IN ('issue', 'verify')),
    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'processing', 'complete', 'failed')),
    file_name TEXT NOT NULL,
    mime_type TEXT DEFAULT '',
    storage_path TEXT NOT NULL,
    tracking_id TEXT DEFAULT '',
    document_id UUID REFERENCES public.verified_documents(id) ON DELETE SET NULL,
    pricing_tier TEXT NOT NULL DEFAULT 'standard',
    coins_charged INTEGER NOT NULL DEFAULT 0,
    result JSONB,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_document_jobs_user_created
    ON public.document_jobs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_document_jobs_status
    ON public.document_jobs(status);

ALTER TABLE public.document_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own document jobs" ON public.document_jobs;
CREATE POLICY "Users can view own document jobs"
    ON public.document_jobs FOR SELECT
    USING (auth.uid() = user_id);

-- ============================================================================
-- 5. Safely extend existing `verification_logs` table with score columns
-- ============================================================================
ALTER TABLE public.verification_logs
    ADD COLUMN IF NOT EXISTS verification_score NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS score_breakdown JSONB DEFAULT '{}'::jsonb;

-- ============================================================================
-- 6. Pricing Helper Function (59 partner_org / 69 partner_company / 99 normal)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.get_document_price_coins(
    p_user_id UUID,
    p_org_id UUID DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_price INTEGER;
BEGIN
    IF p_org_id IS NOT NULL THEN
        SELECT price_per_document INTO v_price
        FROM public.trust_organizations
        WHERE id = p_org_id AND status = 'verified'
        LIMIT 1;

        IF v_price IS NOT NULL THEN
            RETURN v_price;
        END IF;
    END IF;

    SELECT price_per_document INTO v_price
    FROM public.trust_organizations
    WHERE user_id = p_user_id AND status = 'verified'
    ORDER BY price_per_document ASC
    LIMIT 1;

    RETURN COALESCE(v_price, 99);
END;
$$;

COMMIT;
