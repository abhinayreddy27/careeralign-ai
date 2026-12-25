# E2E Test Report — CareerAlign AI V4

## Local Verification Suite
- `npm.cmd run lint`: **PASS** (`eslint .`, `0` errors, `0` warnings)
- `npm.cmd run typecheck`: **PASS** (`tsc --noEmit`, `0` errors)
- `npm.cmd test`: **PASS** (`9/9` test files, **`49/49` tests**)
  - Includes [final-quality-gate.test.ts](file:///c:/Users/abhinayreddy/Desktop/personal/tests/unit/final-quality-gate.test.ts) (`10` tests covering 6 synthetic candidate personas, backlog/CGPA cutoffs, ambiguous JDs, unified `REST`/`RESTful` + section-evidence parity across ATS/Readiness/Smart Apply, zero-fabrication tailoring, `parseAndValidateAiJson` malformed/non-JSON/schema failure + `429`/`504` classification, `redactPii`, and backup schema integrity).
- `npm.cmd run build`: **PASS** (`next build --webpack`, `50` App Router pages & APIs including `/api/feedback` compiled cleanly)
- `npx.cmd playwright test --retries=0`: **PASS** (`8/8` tests passed across `chromium` desktop and `mobile-chrome` in `23.3s`, including `/help` privacy-preserving feedback PII redaction flow and Smart Apply `REST` parity assertion)

## Live Brave Production Audit (`https://careeralign-ai-ten.vercel.app/`, commit `75dcb43`)
Executed using Playwright with the local Brave binary (`C:\Users\abhinayreddy\AppData\Local\BraveSoftware\Brave-Browser\Application\brave.exe`):
- **Health & SEO**: `/api/health` returned `HTTP 200` (`supabase: "configured"`, `gemini: "configured"`, `latexCompiler: "reachable"`, `razorpay: "disabled"`); `/manifest.webmanifest`, `/sitemap.xml`, and `/robots.txt` all returned `HTTP 200`.
- **Responsive & UI Verification**:
  - Homepage (`1440x900` & `390x844`): zero horizontal overflow (`desktopOverflow: false`, `mobileOverflow: false`), mobile navigation drawer opens (`drawerVisible: true`), `0` console errors, `0` page errors.
  - `/templates`: 18-template catalog loaded (`templatesVisible: true`).
  - `/pricing`: Free non-commercial staging notice visible; `₹499` hidden.
  - `/privacy`: Supabase & AI disclosure visible.
  - `/help`: Privacy-Preserving Feedback UI rendered; entering test email/phone/URL-token triggered live PII redaction warning.
- **Auth & API Guard Verification**: Unauthenticated requests to `/api/feedback`, `/api/ats/analyze`, `/api/ai/optimize`, and `/api/account/export` returned `HTTP 401`; `/builder` redirected to `/login`.

## Prior Live Two-Account Verification (`02d051d`, Chrome)
Previously verified on Vercel + Supabase with two isolated accounts: independent resume storage (`twoAccountIsolationPassed: true`), fresh-account ATS persistence without prior manual resume save (`accountBAtsNoFkError: true`, `100/100` parseability), and account deletion (`200`).

## Live Authenticated Chrome Verification (`https://careeralign-ai-ten.vercel.app/`, commit `8043a2b`)
Executed directly against the deployed Vercel + Supabase instance via Chrome DevTools (`127.0.0.1:9222`) using temporary QA account `qa.v4.live@gmail.com` (subsequently deleted):
- **Smart Apply Studio Unified Skill Parity (`REST` Fix)**: Tested a Senior Backend Engineer JD requiring `TypeScript, PostgreSQL, REST, Docker` (preferred `Kubernetes`). **Application Readiness Checker** reported `Mandatory Skills: met` with verified provenance `REST (Experience (FinPulse Technologies))`, matching **ATS Engine** (`Before ATS Est: 98/100`, `Updated ATS Est: 98/100`, `Writing Quality: 100/100`, `PDF: passed (2069 chars)`, `DOCX: passed (1910 chars)`) and tailored summary output with zero mismatch.
- **Privacy-Preserving Feedback (`/help` -> `POST /api/feedback`)**: Submitted feedback containing synthetic email, phone (`+91 98765 43210`), and `?token=secret123` while signed in; server returned receipt `fb-bd18de1b` with `[REDACTED_EMAIL]`, `[REDACTED_PHONE]`, and `[REDACTED]`.
- **Account Export & Deletion**: `GET /api/account/export` returned `HTTP 200` (`hasExportedAt: true`); `DELETE /api/account/delete` returned `HTTP 200`, and refreshing Supabase Auth Users confirmed `qa.v4.live@gmail.com` was removed (`Total: 3 users`).

## Untested Scope
- Multi-engine Safari/WebKit and Firefox automated runs and manual assistive screen-reader testing were not executed.
