# Feature Checklist — CareerAlign AI V4

Status Scale: **PASS** | **FAIL** | **PARTIAL** | **NOT TESTED**

- **PASS**: **Master Candidate Profile (`/master-profile`)** — 18 sections + `careerPreferences` (work authorization, preferred locations, active backlogs, work arrangement) + `factSources` origin & verification status.
- **PASS**: **Intelligent JD Analyzer (`/jd-analyzer`, `jd-parser.ts`)** — Role, company, industry, seniority, work mode, employment type, deadline, batch/CGPA criteria (both prefix and suffix formats), explicitly required vs preferred classification, `REST`/`rest` normalization, prompt-injection stripping, SSRF-safe `/api/jd/fetch-url`.
- **PASS**: **Application Readiness Checker (`evaluateApplicationReadiness`)** — Checks education, graduation year/batch, CGPA cutoff, backlogs, experience duration, mandatory skills, certifications, location/work authorization (`met` / `unmet` / `missing_info` / `unclear`) without fabricating facts.
- **PASS**: **Human Writing Quality & Candidate-Side Recruiter Review (`v4-engines.ts`)** — Detects AI clichés, buzzwords, repeated verbs/skills, vague bullets, long sentences; applies safe punctuation/dedup fixes; lists strengths, weaknesses, uncertainties, and recruiter questions.
- **PASS**: **Smart Apply Studio (`/smart-apply`)** — Multi-step validated agent (`tailor_jd`), cancellation, readiness check, before/after PDF+DOCX extraction ATS, truthful diff accept/reject/undo, 12-file Application Kit ZIP, and Job Tracker save.
- **PASS**: **AI Optimizer, Cover Letter & LinkedIn Optimizer** — Schema-validated AI calls (`parseAndValidateAiJson`, `429`/`504`/`502` handling), Supabase sync on AI accept/undo, and deterministic truthful fallbacks.
- **PASS**: **Privacy-Preserving Feedback & Bug Reporting (`/help`, `/api/feedback`)** — Client warning badge and server `redactPii` stripping emails, international phones, Bearer/API keys, and URL query tokens before receipt storage or `audit_logs` diagnostic writes.
- **PASS**: **Rejection Intelligence Center (`/rejection-intelligence`) & Dashboard Funnel** — Rejection email parser, 8 outcome stages, missing-skill pattern analysis, and real Application -> Offer funnel counts.
- **PASS**: **All 18 Resume Templates, Word Editor & LaTeX Studio** — Distinct PDF/DOCX/LaTeX outputs + live Render offline Tectonic compilation (`-C`).
- **PASS**: **Live Public & Auth-Guard Brave Browser Check (`75dcb43`)** — Verified `/` (1440px & 390px), `/templates`, `/pricing`, `/privacy`, `/help`, `/api/health`, SEO files, and `401`/login guards in Brave.
- **PARTIAL**: Scanned PDF OCR missing (warns user); paid checkout/billing disabled in free staging (`NEXT_PUBLIC_BILLING_ENABLED=false`).
- **NOT TESTED**: Authenticated live Brave run against `75dcb43` (pending signed-in session); Safari/WebKit E2E; formal screen-reader WCAG 2.2 AA certification.
