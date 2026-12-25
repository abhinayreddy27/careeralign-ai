# Feature Checklist — CareerAlign AI V4

Status Scale: **PASS** | **FAIL** | **PARTIAL** | **NOT TESTED**

- **PASS**: **Master Candidate Profile (`/master-profile`)** — 18 sections + `careerPreferences` (work authorization, preferred locations, active backlogs, work arrangement) + `factSources` origin & verification status.
- **PASS**: **Intelligent JD Analyzer (`/jd-analyzer`, `jd-parser.ts`)** — Role, company, industry, seniority, work mode, employment type, deadline, batch/CGPA criteria, explicitly required vs preferred classification, `REST`/`rest` normalization, prompt-injection stripping, SSRF-safe `/api/jd/fetch-url`.
- **PASS**: **Application Readiness Checker (`evaluateApplicationReadiness`)** — Checks education, graduation year/batch, CGPA cutoff, backlogs, experience duration, mandatory skills, certifications, location/work authorization (`met` / `unmet` / `missing_info` / `unclear`) without fabricating facts.
- **PASS**: **Human Writing Quality & Candidate-Side Recruiter Review (`v4-engines.ts`)** — Detects AI clichés, buzzwords, repeated verbs/skills, vague bullets, long sentences; applies safe punctuation/dedup fixes; lists strengths, weaknesses, uncertainties, and recruiter questions.
- **PASS**: **Smart Apply Studio (`/smart-apply`)** — Multi-step validated agent, cancellation, readiness check, before/after PDF+DOCX extraction ATS, truthful diff accept/reject/undo, 12-file Application Kit ZIP, and Job Tracker save.
- **PASS**: **Rejection Intelligence Center (`/rejection-intelligence`)** — Rejection email parser distinguishing generic templates vs disclosed reasons, 8 outcome stages, missing-skill pattern analysis, private local storage.
- **PASS**: **Career Readiness Dashboard (`/dashboard`)** — Real Application -> Shortlist -> Assessment -> Interview -> Offer funnel computed from actual logged data (`0` / `null` safe).
- **PASS**: **All 18 Resume Templates, Word Editor & LaTeX Studio** — Distinct PDF/DOCX/LaTeX outputs + live Render offline Tectonic compilation (`-C`).
- **PASS**: **Auth, Two-Account Live Isolation, Exports & Deletion** — Verified live on `https://careeralign-ai-ten.vercel.app/`.
- **PARTIAL**: Scanned PDF OCR missing (warns user); paid checkout/billing disabled in free staging (`NEXT_PUBLIC_BILLING_ENABLED=false`).
- **NOT TESTED**: Automated Safari/WebKit and Brave manual run; formal screen-reader WCAG 2.2 AA certification.
