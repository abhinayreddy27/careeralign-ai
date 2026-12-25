# Deployment Guide — CareerAlign AI V4

## Live Services (Free Non-Commercial Stack)
- **Web App**: Vercel Hobby — `https://careeralign-ai-ten.vercel.app/` (auto-deploys `abhinayreddy27/careeralign-ai` `main`)
- **Database & Auth**: Supabase Free — project `zyndrqpxhbghvjuvodhk`
- **LaTeX Compiler**: Render Free Docker — `https://careeralign-latex-compiler.onrender.com` (`services/latex-compiler/`)

## Migrations
Run [apply_all_safe.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/apply_all_safe.sql) (or `001_initial_schema.sql` -> `002_rbac_and_soft_delete.sql` -> `003_grants.sql` -> `seed.sql` -> `NOTIFY pgrst, 'reload schema'`). All statements are additive/idempotent and preserve existing user data.

## Environment Variables (Vercel Production)
- `NEXT_PUBLIC_APP_URL=https://careeralign-ai-ten.vercel.app`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY` (`GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`)
- `LATEX_COMPILER_URL=https://careeralign-latex-compiler.onrender.com`, `LATEX_COMPILER_API_KEY` (must match Render)
- `NEXT_PUBLIC_BILLING_ENABLED=false` (free non-commercial staging)

## Rollback
Use Vercel `Deployments -> Instant Rollback` or Render `Deploys -> Redeploy` on any prior `Ready` commit without modifying database tables.
