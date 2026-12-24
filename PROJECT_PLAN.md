# CareerAlign AI — Project Plan

## Overview
CareerAlign AI is an all-in-one AI resume creation, ATS analysis, and career preparation platform built with Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL + Auth + Storage), Gemini API, TipTap, Monaco Editor, PDF.js, and an isolated Dockerized Tectonic/TeX Live LaTeX compilation service.

## Architecture Summary
- **Frontend**: Next.js App Router (`src/app`), TypeScript, Tailwind CSS, shadcn/ui, Lucide icons, TipTap (Word-style editor), Monaco Editor (LaTeX Studio), PDF.js (`pdfjs-dist`) for live PDF rendering.
- **Canonical Resume Schema**: Versioned Zod-validated JSON schema (`src/lib/schema/resume.ts`) supporting all 18 structured sections, custom sections, typography/spacing/margin settings, A4/US Letter paper sizes, and fresher/student mode.
- **Template System**: 16+ ATS-friendly & specialized templates (including Jake's Resume MIT-licensed source, Harvard, SWE, Cybersecurity, Cloud, DevOps, Data Analyst, Data Scientist, Indian Engineering Fresher, Internship, Experienced, Academic CV, Traditional ATS, Modern Minimal, Executive, Jake-style Fresher) with live HTML/CSS preview, DOCX export (`docx`), LaTeX `.tex` generation, and PDF export.
- **Import / Export Engine**:
  - Import: PDF (`pdf-parse` / `unpdf`), DOCX (`mammoth`), LaTeX (`.tex` / `.zip` with ZIP-slip & ZIP-bomb protection), JSON, TXT, Markdown, HTML. Extracts sections with confidence/uncertainty markers for user verification.
  - Export: PDF (server-side / print-accurate PDF generation with selectable text, hyperlinks, Unicode, A4/Letter), DOCX (`docx`), `.tex`, `.zip`, `.txt`, `.json`, `.html`, `.md`.
- **Job Description Analyzer & ATS Engine**:
  - Untrusted-input-safe JD parser extracting title, company, required/preferred skills, soft skills, experience, education, certifications, keywords, location.
  - Transparent configurable 100-point ATS estimator (30 keywords, 25 skills, 20 experience/projects, 15 formatting/parseability, 10 completeness) + actual exported document text extraction test + keyword stuffing & duplicate checks.
- **AI Optimization (Gemini API)**:
  - Server-side only (`@google/genai`), Zod-validated structured outputs, rate limiting, token/usage tracking, prompt-injection sanitization, side-by-side diff accept/reject, strict anti-fabrication rules.
- **LaTeX Compiler Service**:
  - Isolated Node/Express + Tectonic/TeX Live Docker service (`services/latex-compiler/`) with `--no-network`, CPU/memory/timeout limits, no `--shell-escape`, path traversal protection.
- **Database & Auth**:
  - Supabase PostgreSQL with normalized schema, RLS policies, indexes, triggers, and storage buckets (`supabase/migrations/`).

## Execution Phases
1. **Phase 1**: Project initialization, Next.js + Tailwind + shadcn/ui + Zod + Vitest + Playwright setup, core UI shell (collapsible sidebar, dark/light mode, command search, toasts), and documentation baseline.
2. **Phase 2**: Database schema & migrations, Supabase Auth (login, register, forgot password, OAuth), middleware protection, and User Dashboard.
3. **Phase 3**: Canonical Resume Schema, 16+ Resume Templates (with attribution/licenses), Visual Resume Builder (18 sections, drag-and-drop, undo/redo, autosave, fresher mode), Word-style TipTap Editor, and Template Gallery.
4. **Phase 4**: Resume Import pipeline (PDF, DOCX, LaTeX/ZIP, JSON, TXT, MD, HTML) with verification UI, and Export pipeline (PDF, DOCX, TEX, ZIP, TXT, JSON, HTML, MD).
5. **Phase 5**: Job Description Analyzer & Transparent ATS Scoring Engine (with actual document extraction test).
6. **Phase 6**: Gemini AI Optimization (tailoring, bullets, summary, skills, grammar, side-by-side diff) with strict truthfulness & schema validation.
7. **Phase 7**: LaTeX Studio (Monaco, file tree, error highlighting, AI error explanation) & Isolated Docker LaTeX Compiler service.
8. **Phase 8**: Cover Letter Generator, Interview Preparation (STAR, HR/Tech/Project), LinkedIn Optimizer, and Job Application Tracker (Table + Kanban + CSV export).
9. **Phase 9**: Settings, Profile, Saved Resumes, Version History, Pricing (Free/Pro + Razorpay test-mode integration), Admin Dashboard, Legal/Help/Error pages.
10. **Phase 10**: Security hardening, unit/integration/E2E tests, live app & export verification, bug fixes, and final audit report.
