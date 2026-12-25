import type { MerkleResult, OnChainMerkleDocument } from "@/lib/merkleVerifier";

export interface VerificationScoreBreakdown {
  overall_score: number;
  text_score?: number;
  chunk_score?: number;
  shingle_jaccard?: number;
  fixed_chunk_overlap?: number;
  char_similarity?: number;
  ngram_similarity?: number;
  token_f1?: number;
  word_hash_match_percent?: number;
  word_hash_sequence_percent?: number;
  matched_word_count?: number;
  expected_word_count?: number;
  uploaded_word_count?: number;
  missing_word_count?: number;
  added_word_count?: number;
  file_hash_match: boolean;
  content_hash_match: boolean;
  merkle_root_match: boolean;
  critical_fields_match: boolean;
  mismatched_fields?: string[];
  match_tier?: string;
}

export interface WordDiff {
  type: string;
  expected: string;
  actual: string;
}

export interface VerifyResult {
  job_id?: string;
  document_id?: string | null;
  document_type: string;
  extracted_data: Record<string, any>;
  knowledge_graph: {
    nodes?: string[];
    edges?: { from: string; to: string; relation: string }[];
  };
  validation: {
    status: string;
    issues?: string[];
    explanation: string;
  };
  content_hash: string;
  file_hash?: string;
  tracking_id?: string;
  matched?: any;
  fileHashMatch?: boolean;
  contentHashMatch?: boolean;
  uploadedPreview?: string;
  originalPreview?: string;
  merkle?: MerkleResult;
  merkleRootMatch?: boolean;
  onChainDoc?: (OnChainMerkleDocument & Record<string, any>) | null;
  verification_score?: number;
  score_breakdown?: VerificationScoreBreakdown;
  word_diffs?: WordDiff[];
  match_tier?: string;
  verification_mode?: "database_ledger" | "blockchain_and_db";
  ocr_model?: string;
  chain_tx_hash?: string;
  chain_block_number?: number | null;
  chain_network?: string;
  chain_explorer_url?: string;
}
