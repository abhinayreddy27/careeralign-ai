# Security Audit — CareerAlign AI

## Controls Audited & Verified
1. **Secret Isolation**: `GEMINI_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LATEX_COMPILER_API_KEY`, and `RAZORPAY_KEY_SECRET` are accessed only in server-side modules (`src/lib/env.ts`, `src/app/api/**`).
2. **Database & RLS (`supabase/migrations/001_initial_schema.sql`)**:
   - Row-Level Security enabled on all 17 normalized tables (`auth.uid() = user_id`).
   - Admins cannot read private `resumes`, `resume_versions`, or `uploaded_documents` by default.
   - *Status*: **Requires external configuration** (live multi-user RLS verification requires a connected Supabase project).
3. **Upload & Archive Security (`src/app/api/import/route.ts`)**:
   - Enforces 10 MB file size limit, extension whitelist, ZIP-slip path traversal rejection (`..`, leading `/`), and 15 MB / 60-entry ZIP-bomb guard.
4. **LaTeX Compiler Isolation (`services/latex-compiler/`, `src/lib/latex/security.ts`, `src/app/api/latex/compile/route.ts`)**:
   - Blocks `\write18`, `\immediate\write`, `\openout`, `\openin`, absolute `\input`/`\include`, and `../` traversal (verified by unit test).
   - Enforces per-user SHA-256 compilation cache isolation (`${userScope}:${hash}`).
   - Docker configuration enforces read-only rootfs, `cap_drop: ALL`, `no-new-privileges: true`, 1 CPU, 512M RAM, 15s timeout.
   - *Status*: **Requires external configuration** (Docker is not installed on this host).
5. **Prompt-Injection Defense (`src/lib/ats/jd-parser.ts`, `src/lib/ai/provider.ts`)**:
   - `sanitizeUntrustedText` strips instruction-override patterns before ATS/AI processing (verified by unit & Playwright E2E tests).
6. **Dependency Vulnerability Audit (`npm.cmd audit --omit=dev`)**:
   - Ran `npm.cmd audit fix` which patched `dompurify` and `uuid`.
   - Remaining reported advisories: `zod <4.6.6` (via `@google/genai`, requires breaking major upgrade to `zod@4`), plus dev-only `vitest`/`tinypool` (requires breaking upgrade to `vitest@5`).
