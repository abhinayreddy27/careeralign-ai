# Architecture — CareerAlign AI

## High-Level Layers
1. **Presentation (`src/app/`, `src/components/`)**: Next.js App Router pages, collapsible AppShell, Command Search (`Ctrl+K`), ResumePreview, TipTap Word Editor, Monaco LaTeX Studio.
2. **Canonical Schema (`src/lib/schema/resume.ts`)**: Versioned Zod schema (`RESUME_SCHEMA_VERSION = 1`) serving as the single source of truth for structured editing, template switching, and exports.
3. **Document Engines (`src/lib/import/`, `src/lib/export/`, `src/lib/latex/`)**:
   - Export: `pdf-lib` (PDF), `docx` (DOCX), `jszip` (ZIP), LaTeX generator, Markdown/HTML/TXT/JSON.
   - Import: `pdf-parse`, `mammoth`, `jszip` (with ZIP-slip & ZIP-bomb guards), LaTeX/HTML strippers.
4. **ATS & JD Engine (`src/lib/ats/`)**: Deterministic JD requirement classifier with prompt-injection sanitization + configurable 100-point ATS estimator + exported PDF extraction test.
5. **AI Layer (`src/lib/ai/gemini.ts`, `src/app/api/ai/`)**: Server-side Gemini API integration with Zod response validation, rate limiting, timeouts, and strict anti-fabrication system instructions.
6. **Isolated LaTeX Compiler (`services/latex-compiler/`)**: Separate Docker container running Tectonic with `--untrusted`, read-only rootfs, no network/capabilities, and strict input sanitization.
7. **Persistence (`supabase/migrations/`, `src/lib/supabase/`, `src/lib/store/`)**: Normalized PostgreSQL schema with RLS + browser local workspace fallback when Supabase env vars are not configured.
