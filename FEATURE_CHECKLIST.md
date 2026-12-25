# Feature Checklist — CareerAlign AI V3

Status Classification: **PASS** | **FAIL** | **PARTIAL** | **NOT TESTED**

## Bugs & Architecture Remediation
- **PASS**: Fix `ats_analyses_resume_id_fkey` & parent-before-dependent cloud sync ordering (`ensureResumePersistedToCloud` in [supabase-sync.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/store/supabase-sync.ts)).
- **PASS**: Resolve PDF parseability inconsistency (`50/100` vs `90/100` -> `>=95/100`) by removing pipe false-positives in [engine.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/ats/engine.ts) and adding `pdf-parse` empty-text fallback in [pdf-extract.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/import/pdf-extract.ts) (`tests/unit/ats-and-jd.test.ts`).
- **PASS**: Deduplicated cloud-sync toast notifications and race-condition sequence guards (`syncSeqRef`) in [workspace-provider.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/components/providers/workspace-provider.tsx).
- **PASS**: Live sync status pill (`Saving...`, `Saved to cloud`, `Saved locally`, `Sync pending`, `Sync failed`, `Offline · Saved locally`) in [app-shell.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/components/layout/app-shell.tsx).
- **PASS**: Word Editor & LaTeX Studio save/reload persistence and `workspaceEpoch` synchronization.

## Core Platform & Workflows
- **PASS**: All 30 App Router routes including Landing, Login, Register, Forgot Password, Dashboard, Builder, Smart Apply Studio, Templates, JD Analyzer, ATS Checker, AI Optimizer, Word Editor, LaTeX Studio, Cover Letter, Interview Prep, LinkedIn Optimizer, Job Tracker, Master Profile, Career Toolkit, Portfolio, Saved Resumes, Version History, Profile, Settings, Pricing, Help, Privacy, Terms, Admin, 404.
- **PASS**: **Smart Apply Studio** (`/smart-apply`) — source selection, SSRF-safe JD URL import, ATS before/after comparison, truthful accept/reject/undo tailoring, full Application Kit ZIP (`resume.pdf`, `resume.docx`, `resume.tex`, cover letter, recruiter outreach, application email, interview prep, skill gap report, ATS JSON), and Job Tracker persistence.
- **PASS**: **Master Candidate Profile** (`/master-profile`) — 18-section schema support + `factSources` origin tracking and explicit sync approval.
- **PASS**: **18 Resume Templates & Exports** — Template-aware PDF (`pdf-lib` + `DejaVu`), DOCX (`docx`), LaTeX (`tectonic`), HTML, Markdown, TXT, and JSON verified across unit/export tests (`tests/unit/export-audit.test.ts`, `tests/unit/corrective-audit.test.ts`).

## Security, Auth & Database
- **PASS**: Live Supabase schema (`18` tables, `18/18` RLS enabled, `18` template seeds, privilege-escalation trigger, PostgREST grants `003_grants.sql`).
- **PASS**: SSRF guard (`validatePublicHttpUrl` + DNS private-IP check in `/api/jd/fetch-url`) and XSS sanitizer (`sanitizeRichTextHtml`) verified by unit tests (`tests/unit/security-and-v3.test.ts`).
- **PARTIAL**: Scanned PDF OCR is not built-in (warns user when extracted text is sparse); Razorpay checkout & Pro tier remain disabled in free non-commercial staging (`NEXT_PUBLIC_BILLING_ENABLED=false`).
- **NOT TESTED**: Live automated two-account browser switching on Vercel; manual NVDA/JAWS screen-reader WCAG 2.2 AA certification audit; Safari/WebKit browser engine test.
