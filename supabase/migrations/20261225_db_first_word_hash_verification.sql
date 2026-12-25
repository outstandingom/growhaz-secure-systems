BEGIN;

-- ============================================================================
-- Database-First Document Verification + Word-Hash Matching + Optional Blockchain
-- ============================================================================

-- 1. Extend verified_documents with word-level hashes & optional blockchain flags
ALTER TABLE public.verified_documents
    ADD COLUMN IF NOT EXISTS word_hashes JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS shingle_hashes JSONB DEFAULT '[]'::jsonb,
    ADD COLUMN IF NOT EXISTS word_count INTEGER DEFAULT 0,
    ADD COLUMN IF NOT EXISTS anchor_on_blockchain BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS anchor_process_on_blockchain BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS ocr_model TEXT DEFAULT '';

-- 2. Extend document_jobs with optional blockchain opt-in flags
ALTER TABLE public.document_jobs
    ADD COLUMN IF NOT EXISTS anchor_on_blockchain BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS anchor_process_on_blockchain BOOLEAN NOT NULL DEFAULT false;

-- 3. Fast lookup indexes for database-first verification (works without blockchain)
CREATE INDEX IF NOT EXISTS idx_verified_docs_file_hash
    ON public.verified_documents(file_hash);

CREATE INDEX IF NOT EXISTS idx_verified_docs_content_hash
    ON public.verified_documents(content_hash);

CREATE INDEX IF NOT EXISTS idx_verified_docs_tracking_id
    ON public.verified_documents(tracking_id);

COMMIT;
