# GROWHAZ Secure Systems

**GROWHAZ** (`growhaz.com`) is a full-stack cybersecurity, enterprise blockchain trust & document verification, AI automation, and developer platform.

It combines:
1. **AlphaG5 DAST Security Scanner** — An evidence-driven Python + Playwright security scanning engine with 26 active detectors.
2. **Arbitrum One Enterprise Trust & Document Verification Layer** — Gasless backend relayer (`QuickNode` + `Arbitrum One`), `ArDrive/Arweave` permanent document storage, Merkle root & SHA-256 verification, bulk certificate issuance (up to 2,000 certs), QR codes, and full process lifecycle tracking.
3. **Automation Tools Suite** — Website-to-APK/IPA builder, WhatsApp Business AI & DNA Knowledge Graph CRM, Forensic File Scanner, and AI Meeting Assistant.
4. **Services, Mentorship & Coin Economy** — Web/App Development, SEO, Marketing, Mentorship Bookings, Learning Requests marketplace, Partner/Affiliate Program, and Razorpay Coin Wallet.

---

## Ecosystem Architecture

GrowHaz runs across four coordinated repositories backed by **Supabase**, **Render**, **GitHub Actions**, **QuickNode (Arbitrum One)**, and **ArDrive (Arweave)**:

```text
+-----------------------------------------------------------------------------+
|                        GrowHaz Frontend (React + Vite)                      |
|           https://growhaz.com  (growhaz-secure-systems repo)                |
+--------------------------------------+--------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------+
|                    Supabase (Auth, Postgres DB, Storage,                    |
|                         18 Deno Edge Functions)                             |
+----+-------------------------------+-------------------------------+--------+
     |                               |                               |
     | org-trust-api                 | submit-document-job           | trigger-build /
     | (Enterprise Bridge)           | trigger_security_scan         | APK builder
     v                               v                               v
+---------------------------+  +----------------------------+  +-----------------------+
| Render Relayer Backend    |  | GitHub Actions Workers     |  | appify-your-website   |
| (blockchain_backend repo) |  | (growhaz-secure-systems)   |  | (build.yml: 24 inputs)|
| - Express + TypeScript    |  | - AlphaG5 Python/Playwright|  | - Android APK / iOS   |
| - 5-min Keep-Alive Cron   |  | - Server-Side Doc Worker   |  | - Uploads to Supabase |
+----+-----------------+----+  +----------------------------+  +-----------------------+
     |                 |
     v                 v
+--------------+  +------------------+
| Arbitrum One |  | ArDrive/Arweave  |
| (QuickNode)  |  | Permanent Files  |
| GrowhazTrust |  | (₹299 + GST tier)|
| Registry.sol |  +------------------+
+--------------+
```

### Connected Repositories
| Repository | Role |
|---|---|
| `outstandingom/growhaz-secure-systems` | Main GrowHaz web app, AlphaG5 Python DAST scanner, Solidity contracts, Supabase Edge Functions & migrations, GitHub Actions workers |
| `outstandingom/blockchain_backend` | Production Node.js/Express/TypeScript Arbitrum One relayer, QuickNode RPC integration, ArDrive storage, QR code generator, bulk issuance queue, and 5-minute keep-alive workflow |
| `outstandingom/appify-your-website` | Website-to-APK/IPA Gradle & Xcode build pipeline triggered via `trigger-build` |
| `outstandingom/whatsapp-bot` | Dedicated WhatsApp Business AI & DNA Knowledge Graph automation service |

---

## Products, Features & Pricing

All paid self-serve actions deduct **Coins** (`1 Coin = ₹1`, topped up via Razorpay on `/wallet` or paid inline where supported).

### 1. AlphaG5 Security Scanner (`/security-tools`)

| Plan | Price | Scope |
|---|---|---|
| **AlphaG5** | `1,999` coins | Evidence-driven DAST scan covering 12 core vulnerability categories |
| **AlphaG5 Pro** | `4,999` coins | Full DAST + Playwright headless JS/SPA crawling (all 28 listed checks / 26 implemented detectors) |
| **AlphaG5 Enterprise** | `9,999` coins *(Coming Soon / Approval Required)* | Full penetration testing simulation, custom exploit detection & code-level remediation report |

**Implemented AlphaG5 Detectors (`scanner/detectors/registry.py`):**
- **Injection & Client-Side:** SQL Injection (`sqli_detector`), Reflected/Stored XSS (`xss_detector`), DOM XSS (`dom_xss_detector`), Command Injection (`command_injection_detector`), SSTI (`ssti_detector`), XXE (`xxe_detector`), Prototype Pollution (`prototype_pollution_detector`), SSRF (`ssrf_detector`).
- **Access Control & Auth:** Supabase RLS Bypass (`rls_detector`), Authentication Flaws (`auth_detector`), IDOR (`idor_detector`), Mass Assignment (`mass_assignment_detector`), JWT Security (`jwt_detector`), CSRF (`csrf_detector`).
- **API, Logic & Abuse:** Business Logic (`business_logic_detector`), Race Condition (`race_condition_detector`), Rate Limiting (`rate_limit_detector`), File Upload (`file_upload_detector`).
- **Configuration & Data Exposure:** CORS Misconfiguration (`cors_detector`), Security Headers (`headers_detector`), SSL/TLS Analysis (`ssl_detector`), Error Disclosure (`error_disclosure_detector`), GraphQL Introspection (`graphql_detector`), Sensitive Data Exposure (`sensitive_data_detector`), Open Redirect (`open_redirect_detector`), Directory Traversal (`traversal_detector`).
- *(Note: `SmugglingDetector` and `SupplyChainDetector` remain `NOT_IMPLEMENTED` stubs and are excluded from UI claims.)*

**Local Scanner Execution:**
```bash
python -m scanner https://target-website.com --report-id <REPORT_UUID> --js
```

---

### 2. Enterprise Blockchain & Trust Layer (`/blockchain-enterprise`, `/org-dashboard`, `/verify/:id`)

Built for companies, institutes, logistics, and universities to issue tamper-proof certificates, documents, and live supply/process timelines without requiring end users to install MetaMask or hold crypto.

| Service | Price | What Is Stored & Provided |
|---|---|---|
| **Organization / Company Registration** | `₹999 + GST` (one-time) | Anchors company identity & legal metadata on Arbitrum One, unlocks `/org-dashboard` upon Admin approval, and issues an `X-API-Key` |
| **Hash Verification + Basic Process** | `₹99 + GST` / doc | Stores SHA-256 `fileHash`, `contentHash`, `merkleRoot`, `issued_by`, `completed_by`, timestamps, unique Tracking ID (`GHZ-YYYYMMDD-XXXXXXXX`), and QR code on Arbitrum One; original file stays on partner's server and can be SHA-256 cross-checked on GrowHaz |
| **On-Chain Document Storage (ArDrive) + Full Process** | `₹299 + GST` / doc | Permanently uploads document/report to ArDrive/Arweave + anchors on Arbitrum One + supports full multi-stage process lifecycle (`issued`, `approved`, `completed`, `bought`, `delivered`, `verified`) |

**Key Capabilities:**
- **Individual User Mode (`/blockchain`, `/profile`):** Document verification, personal Merkle anchoring, and certificate/hash lookup.
- **Organization Dashboard (`/org-dashboard`):** Protected by admin approval (`trust_organizations.status === "verified"`). Supports single certificate issuance, bulk CSV issuance (100–2,000 certificates), process step logging, revocations, API usage stats, and `X-API-Key` rotation.
- **Public Verification (`/verify/:id`):** Anyone scanning a QR code or searching a Tracking ID (`GHZ-...`), UUID, or hash sees company identity, Arbitrum One block/tx proof (`arbiscan.io`), Merkle root, ArDrive file link (for `₹299` tier), browser-side SHA-256 file cross-check (for `₹99` tier), and complete chronological process steps.

---

### 3. Automation Suite (`/automation`)

| Tool | Pricing | Description |
|---|---|---|
| **Website to App Converter (`Basic`)** | **Free (`₹0`)** | Instant self-serve Android APK with GrowHaz branding & in-app browser |
| **Website to App Converter (`Custom Branding`)** | `₹99` | Custom app icon/logo, splash & status bar colors, offline fallback, Android APK or unsigned iOS IPA |
| **Push Notifications Setup (Managed)** | `₹4,999` *(Contact Us)* | Firebase setup + custom bridge between your mobile app and backend server so your app receives push notifications |
| **Play Store Publishing & Signed Release (Managed)** | `₹9,999` *(Contact Us)* | Play Store-ready signed AAB build, policy compliance & publishing assistance |
| **WhatsApp Business AI & DNA CRM (`/automation/whatsapp`)** | 3 Free Demos, then `₹1–₹2 / conv` | Automated WhatsApp replies, bulk CSV campaigns, and Supabase DNA Knowledge Graph |
| **Forensic File Scanner** | Free | Analyzes uploaded images/PDFs for tampering, metadata anomalies, and AI generation |
| **AI Meeting Assistant** | Paid | Android companion app for meeting recording, AI summaries, OCR, and Q&A |

---

## Frontend Pages & Route Map (`src/App.tsx`)

| Route | Component | Purpose |
|---|---|---|
| `/` | `Index` | Landing page & service overview |
| `/security-tools` | `SecurityTools` | AlphaG5 & AlphaG5 Pro DAST scan launcher |
| `/development`, `/seo`, `/marketing`, `/projects` | `Development`, `SEO`, `Marketing`, `Projects` | Agency service pages & portfolio |
| `/automation` | `Automation` | Automation tools gallery (APK Converter, Forensic Scanner, WhatsApp AI) |
| `/automation/whatsapp` | `WhatsAppAutomation` | WhatsApp AI & DNA Knowledge Graph service portal |
| `/pricing` | `Pricing` | Unified pricing across AlphaG5, WhatsApp AI, and Enterprise Blockchain |
| `/blockchain` | `Blockchain` | Individual document verification, Merkle verification & user blockchain tools |
| `/blockchain-enterprise` | `EnterpriseBlockchain` | Enterprise Arbitrum One trust layer overview & onboarding CTA |
| `/org-dashboard` | `OrgDashboard` | Admin-approved organization console (Issue, Bulk CSV, Process Steps, API Keys) |
| `/verify/:id` | `VerifyDocument` | Public certificate/document & Arbitrum One proof verifier |
| `/profile` | `Profile` | User profile, scan reports, verified docs, APK builds & org approval status |
| `/wallet` | `Wallet` | Coin balance, Razorpay top-up, transactions, leaderboard titles & withdrawals |
| `/admin` | `AdminDashboard` | Admin operations (users, withdrawals, org approvals, partner approvals) |
| `/mentorship`, `/learning-requests` | `Mentorship`, `LearningRequests` | Mentor directory, session booking & peer learning marketplace |
| `/blog`, `/blog/:slug` | `Blog`, `BlogPost` | Security & tech blog (prerendered via `scripts/prerender-blog.mjs`) |
| `/founder/om-uikey`, `/about`, `/contact` | `FounderOmUikey`, `About`, `Contact` | Founder profile, company info & Contact Us intake |
| `/auth`, `/terms`, `/privacy-policy`, `/forensic-whitepaper` | `Auth`, `Terms`, `PrivacyPolicy`, `ForensicWhitepaper` | Authentication, legal pages & forensic whitepaper |

---

## Smart Contracts (`contracts/`)

The repository includes **11 Solidity smart contracts**. For the production enterprise backend, **only 1 contract (`GrowhazTrustRegistry.sol`) needs to be deployed**.

| # | Contract | Network Target | Purpose |
|---|---|---|---|
| **1** | **`GrowhazTrustRegistry.sol` (V2)** | **Arbitrum One** (`42161`) | **Zero-Trust Enterprise Contract.** Enforces per-organization scoped RBAC (`ORG_ADMIN`, `ISSUER`, `REVOKER`, `OPERATOR`, `APPROVER`), on-chain EIP-712 signature verification + nonces + deadlines, explicit `PLATFORM_ORG_ID` isolation, 2-step ownership transfer (with automatic privilege revocation), emergency `pause()`, `bytes32` privacy-first commitments (no plaintext PII), multi-doc paginated `fileHash`/`merkleRoot` lookup, chunked SHA-256 `verifyMerkleProof()`, enforced lifecycle state machine, document versioning, and hybrid PQC (`pqcPublicKeyHash` / `pqcSignatureHash`) support. |
| 2 | `DocumentRegistry.sol` | Legacy / MetaMask | Basic V1 document hash storage |
| 3 | `MerkleDocumentRegistry.sol` | Legacy / MetaMask | Dedicated chunked Merkle root storage |
| 4 | `UserRegistry.sol` | Legacy / MetaMask | Wallet-keyed user IPFS profile registration |
| 5 | `DocumentAccessControl.sol` | Legacy / MetaMask | Wallet-to-wallet document viewing grants/revocations |
| 6 | `ProvenanceRegistry.sol` | Arbitrum Sepolia/One | Append-only multi-version document provenance (`V1 -> V2 -> V3`) |
| 7 | `TimelineLogger.sol` | Legacy Modular Suite | Central event emitter (`TimelineEntry`) for modular contracts |
| 8 | `AuthorizationRegistry.sol` | Legacy Modular Suite | Employee wallet authorization with expiry |
| 9 | `DocumentStatusTracker.sol` | Legacy Modular Suite | Per-document status strings (`pending`, `in-review`, `approved`, `rejected`) |
| 10 | `ProcessManager.sol` | Legacy Modular Suite | Fixed-step template workflow engine |
| 11 | `StepManager.sol` | Legacy Modular Suite | Dynamic runtime workflow step tracker |

### Deploying `GrowhazTrustRegistry.sol` on Arbitrum One
Use the `blockchain_backend` repo with a **dedicated, funded Arbitrum One relayer wallet** (ETH on Arbitrum One required for gas):

```bash
# Deploy GrowhazTrustRegistry.sol only (recommended for production)
npm run contracts:deploy:arbitrum

# Or deploy on Arbitrum Sepolia testnet first
npm run contracts:deploy:sepolia

# Optional: deploy all 11 contracts (legacy MetaMask tabs + GrowhazTrustRegistry)
npm run contracts:deploy:all:arbitrum
```

---

## Render Backend API (`blockchain_backend`)

Base URL: `https://<your-render-service>.onrender.com`  
Authentication: Organization `X-API-Key` header **or** trusted Supabase bridge `X-Backend-Secret` (`BACKEND_SHARED_SECRET`).

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health`, `/api/health` | Health & relayer/ArDrive configuration status |
| `GET` | `/api/v1/pricing` | Enterprise INR + 18% GST pricing catalog |
| `POST` | `/api/v1/organizations/register` | Anchor company on Arbitrum One & issue API key (`₹999 + GST`) |
| `POST` | `/api/v1/certificates/issue` | Issue single doc/cert (`₹99` hash-only or `₹299` ArDrive + process) & return QR + Arbitrum tx |
| `POST` | `/api/v1/certificates/bulk-issue` | Async bulk queue for **100–2,000 certificates** (JSON array or CSV) |
| `GET` | `/api/v1/certificates/bulk-status/:batchId` | Poll bulk batch progress & results |
| `GET` | `/api/v1/certificates/:trackingId/qr` | Render QR code image (`?format=png` or `?format=svg`) |
| `POST` | `/api/v1/processes/:trackingId/steps` | Append on-chain process lifecycle step (`recordProcessStep`) |
| `POST` | `/api/v1/certificates/:trackingId/revoke` | Permanently revoke a certificate/document on-chain & in DB (EIP-712 scoped) |
| `POST` | `/api/v1/certificates/:trackingId/approve` | 2-party approver signature endpoint (`ROLE_APPROVER`, separation of duties) |
| `POST` | `/api/v1/org/issuer-keys` | Register/rotate an organization's scoped ECDSA + PQC issuer key |
| `POST` | `/api/v1/org/issuer-keys/:keyLabel/revoke` | Revoke a compromised or rotated organization issuer key on-chain |
| `GET` | `/api/v1/verify/:identifier` | Public lookup by Tracking ID (`GHZ-...`), UUID, `file_hash`, or `merkle_root` + on-chain state |
| `POST` | `/api/v1/verify/crosscheck` | Multipart file upload or hash verification against Arbitrum One |
| `POST` | `/api/v1/verify/merkle-proof` | Verify a document chunk's Merkle proof locally and on-chain (`verifyMerkleProof`) |
| `GET` | `/api/v1/storage/check/:arweaveId` | Check ArDrive/Arweave gateway storage availability |
| `GET` | `/api/v1/org/stats` | Organization issued docs, revocations, verification logs & coin balance |
| `POST` | `/api/v1/org/keys/rotate` | Generate a new `X-API-Key` and invalidate the previous key hash |

---

## Supabase Edge Functions (`supabase/functions/`)

| Function | Purpose |
|---|---|
| `org-trust-api` | Enterprise org registration, admin approval, pricing tiers, single/bulk issuance, process steps, revocation, and public verification (bridges to Render backend when configured) |
| `submit-document-job` | Multipart file upload (up to 20 MB), server-side coin deduction, Supabase Storage upload, and dispatch to `document-verification.yml` (uses `GITHUB_TOKEN_PAT` + `GITHUB_REPO2`) |
| `anchor-document` | Direct server-side Arbitrum document anchoring |
| `verify-document` | Document hash & verification lookup |
| `trigger_security_scan` | Dispatches AlphaG5 scan workflow (`security-scan.yml` via `GITHUB_TOKEN` + `GITHUB_REPO1`) |
| `trigger-build` | Dispatches `appify-your-website/.github/workflows/build.yml` for APK/IPA builds (24 inputs, push & AAB disabled on self-serve) |
| `build-callback` | Receives GitHub Actions build completion webhook and updates `apk_builds` |
| `create-razorpay-order` | Creates Razorpay payment order for coin top-ups |
| `verify-razorpay-payment` | Verifies Razorpay HMAC signature and credits user coin balance |
| `admin-operations` | Admin dashboard API (user management, withdrawals, partner/org approvals) |
| `send-contact-email` | Contact Us form email delivery |
| `blockchain-register` | Legacy blockchain registration endpoint |
| `alchemy-proxy` | Legacy JSON-RPC proxy |
| `knowledge-graph` | Document knowledge graph helper |
| `pinata-upload`, `filecoin-upload`, `filecoin-archive` | IPFS / Filecoin storage upload helpers |
| `app` | Legacy GitHub scan dispatcher |

---

## GitHub Actions Workflows

- **`.github/workflows/security-scan.yml`** (`growhaz-secure-systems`): Runs Alpha G1 / G2 / G3 (AlphaG5 Python + Playwright) security scans and stores JSON/HTML results in Supabase.
- **`.github/workflows/document-verification.yml`** (`growhaz-secure-systems`): Server-side document hashing, chunked Merkle root generation, and Arbitrum anchoring worker.
- **`alpha-g1-scan.yml` / `alpha-g2-scan.yml`** (`growhaz-secure-systems`): Legacy scanner workflows.
- **`.github/workflows/build.yml`** (`appify-your-website`): Compiles Android `.apk` and unsigned iOS `.ipa` builds and uploads artifacts to Supabase Storage. *(Kept at 24 `workflow_dispatch` inputs to comply with GitHub Actions' 25-input limit.)*
- **`.github/workflows/keep_alive.yml`** (`blockchain_backend`): Pings `<RENDER_BACKEND_URL>/health` every 5 minutes so the Render free/hobby container stays warm.

---

## Environment Variables & Secrets Setup

> Never commit real private keys, API keys, service-role JWTs, or GitHub PATs to Git. Always configure them in your platform secret managers.

### 1. Frontend (`.env.local` / Vercel)
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-anon-key
VITE_BLOCKCHAIN_EXPLORER_URL=https://arbiscan.io
# Optional (only if using legacy MetaMask tabs on /blockchain)
VITE_TRUST_REGISTRY_ADDRESS=0x...
```

### 2. Supabase Edge Function Secrets
```env
# GitHub dispatches
GITHUB_TOKEN=<classic-or-scoped-pat-for-build-and-scan>
GITHUB_REPO=outstandingom/appify-your-website
GITHUB_REPO1=outstandingom/growhaz-secure-systems

# Document verification worker dispatch (separate PAT/repo)
GITHUB_TOKEN_PAT=<pat-with-actions-write-on-growhaz-secure-systems>
GITHUB_REPO2=outstandingom/growhaz-secure-systems
GITHUB_REF=main

# Render backend bridge & Arbitrum One
RENDER_BACKEND_URL=https://your-service.onrender.com
BACKEND_SHARED_SECRET=<32-byte-random-hex-shared-with-render>
TRUST_REGISTRY_ADDRESS=0x...
BLOCKCHAIN_RPC_URL=<your-quicknode-arbitrum-one-url>
BLOCKCHAIN_PRIVATE_KEY=0x<brand-new-funded-arbitrum-relayer-key>
KMS_ENCRYPTION_KEY=<64-char-hex-aes-256-gcm-envelope-key-shared-across-workers>
CHAIN_NETWORK=arbitrumOne

# Payments & Email (configured per your Razorpay / email provider)
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
```

### 3. Render Backend (`blockchain_backend`)
```env
PORT=8787
NODE_ENV=production
FRONTEND_BASE_URL=https://growhaz.com
ALLOWED_ORIGINS=https://growhaz.com,https://www.growhaz.com,http://localhost:8080,http://localhost:5173
QUICKNODE_RPC_URL=<your-quicknode-arbitrum-one-url>
RELAYER_PRIVATE_KEY=0x<brand-new-funded-arbitrum-relayer-key>
KMS_ENCRYPTION_KEY=<same-64-char-hex-key-for-wrapping-independent-issuer-keys>
REQUIRE_ONCHAIN=true
INITIAL_OWNER_ADDRESS=<optional-gnosis-safe-multisig-address>
TRUST_REGISTRY_ADDRESS=0x<deployed-GrowhazTrustRegistry-address>
CHAIN_NETWORK=arbitrumOne
CHAIN_EXPLORER_URL=https://arbiscan.io
ARDRIVE_API_KEY=<your-ardrive-turbo-api-key>
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>
BACKEND_SHARED_SECRET=<same-secret-as-supabase>
```

> **Security Architecture Note (V2 Hardened):** Every issuer and organization uses independently generated CSPRNG ECDSA secp256k1 + FIPS 204 **ML-DSA-65** signing keys stored wrapped under AES-256-GCM (`KMS_ENCRYPTION_KEY`) in `public.trust_issuer_keys` — never derived from a single shared secret. Encrypted documents use FIPS 203 **ML-KEM-768** + HKDF-SHA256 + AES-256-GCM. On-chain settlement signatures on Arbitrum One remain secp256k1 ECDSA per EVM consensus rules.

### 4. GitHub Actions Variables & Secrets
- **`blockchain_backend` Repo Variable:** `RENDER_BACKEND_URL` (for the 5-minute `keep_alive.yml` ping)
- **`growhaz-secure-systems` Repo Secrets:** `SUPABASE_URL`, `SUPABASE_KEY` / `SUPABASE_SERVICE_ROLE_KEY`, `TRUST_REGISTRY_ADDRESS`, `BLOCKCHAIN_RPC_URL`, `BLOCKCHAIN_PRIVATE_KEY`, `KMS_ENCRYPTION_KEY`

---

## Local Development & Build

### Web Frontend
```bash
npm install
npm run dev        # Starts Vite dev server
npm run build      # Production build + scripts/prerender-blog.mjs
npm run test       # Runs Vitest suite
```

### Python AlphaG5 Security Scanner
```bash
pip install requests beautifulsoup4 playwright cryptography
playwright install chromium
python -m scanner https://example.com --report-id test-local --js
```

---

## Security & Operational Hygiene
- **Separate Relayer Wallet:** Always use a dedicated, low-balance relayer wallet funded only with Arbitrum One ETH gas (`$2–$5` to start) for backend signing. Never reuse personal wallets or store keys in `.env` files that get committed to Git.
- **Git History & `.gitignore`:** `.env`, `.env.*`, and editor swap files (`*.swp`) are excluded by `.gitignore`.
- **Edge Function Auth:** Restrict legacy endpoints (`blockchain-register`, `alchemy-proxy`, `build-callback`) with JWT/shared-secret verification and strict `ALLOWED_ORIGINS` before scaling relayer wallet balances.

---

## License
Proprietary — **GROWHAZ Secure Systems**.
