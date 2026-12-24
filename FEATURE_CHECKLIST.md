# CareerAlign AI — Audited Feature Checklist

Classification Scale:
- **Verified and working**
- **Implemented but not fully verified**
- **Requires external configuration**
- **Partially implemented**
- **Missing**
- **Failed**

## Core Platform & Navigation
- [x] **Verified and working**: Landing, Dashboard, Builder, Templates, ATS Checker, JD Analyzer, Job Tracker, Master Profile, Career Toolkit, Portfolio, Saved Resumes, Version History, Settings, Admin, Help, Privacy, Terms, 404.
- [x] **Verified and working**: Mobile & Desktop responsive header/sidebar, light/dark themes, Command Search (`Ctrl+K`).

## Resume Builder, Master Profile & Reliability
- [x] **Verified and working**: Canonical Zod schema (18 sections + custom sections), Fresher Mode, Auto-Page-Fit, Print Preview, Crash Recovery Drafts, Multi-Tab Conflict Detection, Soft Deletion & Trash Restoration, Version Comparison & Rollback.
- [x] **Verified and working**: Master Candidate Profile with explicit fact-change approval gate.

## Templates, Import & Export
- [x] **Verified and working**: All 18 templates PDF export & text extraction verified (`tests/unit/export-audit.test.ts`), including Jake's Resume (MIT attribution), International CV, and Biodata.
- [x] **Verified and working**: DOCX, TEX, ZIP, TXT, JSON, HTML, MD exports; PDF/DOCX/TEX/ZIP/JSON/TXT/MD/HTML imports with ZIP-bomb & path-traversal protection.
- [ ] **Partially implemented**: Direct `pdf-lib` PDF export uses WinAnsi Helvetica (non-Latin-1 glyphs like `₹` stripped; full Unicode supported in DOCX/HTML/LaTeX).
- [ ] **Missing**: Built-in OCR module for scanned image-only PDFs (warns user instead).

## JD Analyzer & ATS Engine
- [x] **Verified and working**: Prompt-injection sanitization, synonym/abbreviation matching, mandatory vs preferred skills, separated General Quality / PDF+DOCX Parseability / JD Matching / Job Eligibility scores, date consistency & keyword stuffing checks.

## AI Architecture & Career Toolkit
- [x] **Verified and working**: Provider-independent AI interface (`src/lib/ai/provider.ts`), Skill Gap, Learning Roadmap, Multi-Job Comparison, Email/Bio generators, Portfolio HTML export, GitHub public repo import, verified CGPA formulas (CBSE, VTU, Anna, Mumbai).
- [ ] **Requires external configuration**: Live Gemini (`GEMINI_API_KEY`) and OpenAI (`OPENAI_API_KEY`) API calls.

## LaTeX Studio & Database
- [x] **Verified and working**: Monaco Editor, multi-file tree, snippets, zoom/page controls, SHA-256 per-user cache isolation, cancellation, security primitive blocking.
- [ ] **Requires external configuration**: Live Tectonic Docker compiler (`docker compose up -d latex-compiler`), Supabase Auth/PostgreSQL RLS (`001_initial_schema.sql`), Razorpay test mode.
- [ ] **Implemented but not fully verified**: Automated axe-core / manual screen-reader WCAG 2.2 AA audit; live multi-user Supabase RLS test.
