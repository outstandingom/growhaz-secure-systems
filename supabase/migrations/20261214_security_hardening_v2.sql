BEGIN;

-- ============================================================================
-- 1. Harden existing `trust_organizations` with explicit ALTER TABLE & RLS
-- ============================================================================
ALTER TABLE public.trust_organizations
    ADD COLUMN IF NOT EXISTS pricing_tier TEXT NOT NULL DEFAULT 'partner_org',
    ADD COLUMN IF NOT EXISTS price_per_document INTEGER NOT NULL DEFAULT 59,
    ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS suspended_reason TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS require_approval BOOLEAN NOT NULL DEFAULT false;

-- Ensure new organizations ALWAYS start as pending_review
ALTER TABLE public.trust_organizations
    ALTER COLUMN status SET DEFAULT 'pending_review';

-- Normalize any invalid/empty status safely before applying CHECK constraint
UPDATE public.trust_organizations
SET status = 'pending_review'
WHERE status IS NULL OR status NOT IN ('pending_review', 'verified', 'suspended', 'rejected');

ALTER TABLE public.trust_organizations
    DROP CONSTRAINT IF EXISTS trust_organizations_status_check;
ALTER TABLE public.trust_organizations
    ADD CONSTRAINT trust_organizations_status_check
    CHECK (status IN ('pending_review', 'verified', 'suspended', 'rejected'));

ALTER TABLE public.trust_organizations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert own trust organizations" ON public.trust_organizations;
DROP POLICY IF EXISTS "Users can update own trust organizations" ON public.trust_organizations;
DROP POLICY IF EXISTS "Users can delete own trust organizations" ON public.trust_organizations;

REVOKE INSERT, UPDATE, DELETE ON public.trust_organizations FROM authenticated, anon;

DROP POLICY IF EXISTS "Users can view own trust organizations" ON public.trust_organizations;
CREATE POLICY "Users can view own trust organizations"
    ON public.trust_organizations FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- Secure RPC for ordinary authenticated users: forces status = 'pending_review'
CREATE OR REPLACE FUNCTION public.submit_organization_registration(
    p_org_name TEXT,
    p_org_type TEXT DEFAULT 'company',
    p_domain TEXT DEFAULT '',
    p_registration_number TEXT DEFAULT '',
    p_contact_email TEXT DEFAULT '',
    p_pricing_tier TEXT DEFAULT 'partner_org',
    p_api_key_hash TEXT DEFAULT '',
    p_api_key_prefix TEXT DEFAULT ''
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id UUID := auth.uid();
    v_org_id UUID := gen_random_uuid();
    v_tier TEXT;
    v_price INTEGER;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;
    IF COALESCE(trim(p_org_name), '') = '' THEN
        RAISE EXCEPTION 'org_name is required';
    END IF;

    v_tier := CASE
        WHEN p_pricing_tier IN ('partner_org', 'partner_company', 'standard') THEN p_pricing_tier
        WHEN lower(COALESCE(p_org_type, '')) IN ('college', 'institute', 'coaching', 'government') THEN 'partner_org'
        ELSE 'partner_company'
    END;

    v_price := CASE v_tier
        WHEN 'partner_org' THEN 59
        WHEN 'partner_company' THEN 69
        ELSE 99
    END;

    INSERT INTO public.trust_organizations (
        id,
        user_id,
        org_name,
        org_type,
        pricing_tier,
        price_per_document,
        domain,
        registration_number,
        contact_email,
        api_key_hash,
        api_key_prefix,
        status
    ) VALUES (
        v_org_id,
        v_user_id,
        trim(p_org_name),
        COALESCE(NULLIF(trim(p_org_type), ''), 'company'),
        v_tier,
        v_price,
        COALESCE(trim(p_domain), ''),
        COALESCE(trim(p_registration_number), ''),
        COALESCE(trim(p_contact_email), ''),
        p_api_key_hash,
        p_api_key_prefix,
        'pending_review'
    );

    RETURN v_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_organization_registration(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_organization_registration(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- ============================================================================
-- 2. Scoped Organization Members & Role Matrix (RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.trust_org_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.trust_organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL
        CHECK (role IN ('org_admin', 'issuer', 'approver', 'revoker', 'operator', 'verifier')),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'active', 'revoked')),
    approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (org_id, user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_trust_org_members_org_user ON public.trust_org_members(org_id, user_id);
ALTER TABLE public.trust_org_members ENABLE ROW LEVEL SECURITY;

REVOKE INSERT, UPDATE, DELETE ON public.trust_org_members FROM authenticated, anon;
DROP POLICY IF EXISTS "Users can view own org memberships" ON public.trust_org_members;
CREATE POLICY "Users can view own org memberships"
    ON public.trust_org_members FOR SELECT
    TO authenticated
    USING (auth.uid() = user_id);

-- ============================================================================
-- 3. Independent Per-Issuer Cryptographic Keys (ECDSA + ML-DSA-65 + KMS Envelope)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.trust_issuer_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.trust_organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    key_id_label TEXT NOT NULL UNIQUE,
    key_id_hash TEXT NOT NULL UNIQUE,
    ecdsa_address TEXT NOT NULL UNIQUE,
    encrypted_ecdsa_privkey TEXT NOT NULL,
    ml_dsa_65_public_key_b64 TEXT NOT NULL,
    encrypted_ml_dsa_65_privkey TEXT NOT NULL,
    pqc_public_key_hash TEXT NOT NULL,
    key_version INTEGER NOT NULL DEFAULT 1,
    role_mask INTEGER NOT NULL DEFAULT 2,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'rotated', 'revoked')),
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    revoked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trust_issuer_keys_org_user ON public.trust_issuer_keys(org_id, user_id, status);
CREATE INDEX IF NOT EXISTS idx_trust_issuer_keys_hash ON public.trust_issuer_keys(key_id_hash);
ALTER TABLE public.trust_issuer_keys ENABLE ROW LEVEL SECURITY;

-- Private key material must NEVER be exposed to authenticated/anon clients
REVOKE ALL ON public.trust_issuer_keys FROM authenticated, anon;

-- ============================================================================
-- 4. Scoped Organization API Keys (Never grant blanket all-operation power)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.trust_api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    org_id UUID NOT NULL REFERENCES public.trust_organizations(id) ON DELETE CASCADE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    key_hash TEXT NOT NULL UNIQUE,
    key_prefix TEXT NOT NULL,
    scopes TEXT[] NOT NULL DEFAULT ARRAY['verify'],
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked')),
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trust_api_keys_hash ON public.trust_api_keys(key_hash);
ALTER TABLE public.trust_api_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trust_api_keys FROM authenticated, anon;

-- ============================================================================
-- 5. Extend `verified_documents` & `document_jobs` with Issuer/PQC/Lifecycle/Retry Columns
-- ============================================================================
ALTER TABLE public.verified_documents
    ADD COLUMN IF NOT EXISTS issuer_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS issuer_key_id TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS issuer_ecdsa_address TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS issuer_signature TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS pqc_algorithm TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS pqc_signature_b64 TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS pqc_signature_hash TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS approver_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approver_key_id TEXT DEFAULT '',
    ADD COLUMN IF NOT EXISTS previous_document_id UUID REFERENCES public.verified_documents(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS superseded_by_document_id UUID REFERENCES public.verified_documents(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1,
    ADD COLUMN IF NOT EXISTS document_state TEXT NOT NULL DEFAULT 'submitted';

ALTER TABLE public.document_jobs
    ADD COLUMN IF NOT EXISTS attempt_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS max_attempts INTEGER NOT NULL DEFAULT 3,
    ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
    ADD COLUMN IF NOT EXISTS dead_lettered BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS idx_document_jobs_idempotency
    ON public.document_jobs(idempotency_key)
    WHERE idempotency_key IS NOT NULL;

COMMIT;
