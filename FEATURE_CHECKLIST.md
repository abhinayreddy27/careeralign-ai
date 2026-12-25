# CareerAlign AI — Audited Feature Checklist

Classification Scale:
- **Verified and working**
- **Implemented but not fully verified**
- **Requires external configuration**
- **Partially implemented**
- **Missing**
- **Failed**

## Core Platform, SEO & Navigation
- [x] **Verified and working**: Landing, Dashboard, Builder, Templates, ATS Checker, JD Analyzer, Job Tracker, Master Profile, Career Toolkit, Portfolio, Saved Resumes, Version History, Settings, Admin, Help, Privacy, Terms, 404.
- [x] **Verified and working**: Public responsive hamburger navigation (`PublicNavbar`), `AppShell` sidebar, light/dark themes, Command Search (`Ctrl+K`), zero horizontal overflow across `360px`–`1920px`.
- [x] **Verified and working**: Custom SVG favicon (`/icon.svg`), Open Graph & canonical metadata, `/sitemap.xml` (public routes only), and `/robots.txt` (disallowing private/authenticated/admin/API routes).
- [x] **Verified and working**: Free non-commercial staging mode (`NEXT_PUBLIC_BILLING_ENABLED=false` hides ₹499 Pro promotions and disables checkout on `/pricing` and `/templates`).

## Resume Builder, Master Profile & Reliability
- [x] **Verified and working**: Canonical Zod schema (18 sections + custom sections), Fresher Mode, Auto-Page-Fit, Print Preview, Crash Recovery Drafts, Multi-Tab Conflict Detection, Soft Deletion & Trash Restoration, Version Comparison & Rollback.
- [x] **Verified and working**: Master Candidate Profile with explicit fact-change approval gate.

## Templates, Import & Export
- [x] **Verified and working**: All 18 templates rendered with real `<ResumePreview>` thumbnails and fullscreen preview modal on `/templates`, plus distinct PDF, DOCX, and LaTeX outputs (`tests/unit/corrective-audit.test.ts` and `tests/unit/export-audit.test.ts`).
- [x] **Verified and working**: DOCX, TEX, ZIP, TXT, JSON, HTML, MD exports; PDF/DOCX/TEX/ZIP/JSON/TXT/MD/HTML imports with ZIP-bomb & path-traversal protection.
- [ ] **Missing**: Built-in OCR module for scanned image-only PDFs (warns user instead).

## JD Analyzer & ATS Engine
- [x] **Verified and working**: Prompt-injection sanitization, synonym/abbreviation matching, mandatory vs preferred skills, separated General Quality / PDF+DOCX Parseability / JD Matching / Job Eligibility scores, date consistency & keyword stuffing checks, and `Sample ATS Est: 92/100 (Demo)` labeling on homepage.

## AI Architecture & Career Toolkit
- [x] **Verified and working**: Provider-independent AI interface (`src/lib/ai/provider.ts`), Skill Gap, Learning Roadmap, Multi-Job Comparison, Email/Bio generators, Portfolio HTML export, GitHub public repo import, verified CGPA formulas (CBSE, VTU, Anna, Mumbai).
- [ ] **Requires external configuration**: Live Gemini (`GEMINI_API_KEY`) and OpenAI (`OPENAI_API_KEY`) API calls (kept restricted to synthetic data during free-tier staging).

## LaTeX Studio & Database
- [x] **Verified and working**: Monaco Editor, multi-file tree, snippets, zoom/page controls, SHA-256 per-user cache isolation, cancellation, security primitive blocking.
- [ ] **Implemented but not fully verified**: Automated axe-core / manual screen-reader WCAG 2.2 AA audit; live two-account Supabase RLS & cross-device sync test; live end-to-end authenticated user workflows on the deployed Vercel + Render + Supabase stack.
