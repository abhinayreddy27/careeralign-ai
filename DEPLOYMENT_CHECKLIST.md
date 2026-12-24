# Deployment Checklist, Rollback & Backup Procedures

## 1. Required Environment Variables
See `.env.example`:
- `NEXT_PUBLIC_APP_URL` — Public HTTPS URL of the Next.js app.
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Supabase client credentials.
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase admin key (never expose to client).
- `AI_PROVIDER` (`gemini` or `openai`), `GEMINI_API_KEY` / `OPENAI_API_KEY` — Server-only AI credentials.
- `LATEX_COMPILER_URL` & `LATEX_COMPILER_API_KEY` — Isolated Docker Tectonic service URL & shared secret.
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `NEXT_PUBLIC_RAZORPAY_ENABLED` — Optional payment config.

## 2. Pre-Deployment Checklist
1. Apply `supabase/migrations/001_initial_schema.sql` to target PostgreSQL database and verify RLS is enabled on all 17 tables.
2. Deploy `services/latex-compiler/Dockerfile` with read-only rootfs, `cap_drop: ALL`, `no-new-privileges`, and `1.0 CPU / 512M RAM`.
3. Run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd test`, and `npm.cmd run build`.
4. Verify `/api/health` returns `"status": "ok"` and expected service states.

## 3. Rollback Instructions
- **Next.js (Vercel)**: Promote the previous known-good deployment from Vercel Deployments (`vercel rollback`).
- **LaTeX Compiler Container**: Re-deploy the previous immutable Docker image tag (`docker compose up -d --no-deps latex-compiler`).
- **Database**: Prefer forward-fix migrations; if an emergency rollback is required, restore from the pre-migration Supabase point-in-time recovery (PITR) snapshot.

## 4. Backup & Recovery Procedures
- **PostgreSQL**: Enable Supabase daily automated backups + Point-in-Time Recovery (PITR) on production projects; run `pg_dump` before schema migrations.
- **User-Level Recovery**: Soft-deleted resumes remain recoverable in Trash (`deleted_at` column / `/saved-resumes`), and users can export full JSON archives anytime from `/settings`.
