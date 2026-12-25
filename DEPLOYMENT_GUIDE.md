# Deployment Guide — CareerAlign AI V3

## Architecture (Free Non-Commercial Stack)
1. **Frontend & API Routes**: Vercel Hobby (`https://careeralign-ai-ten.vercel.app/`), auto-deploys from `abhinayreddy27/careeralign-ai` (`main`).
2. **Database, Auth & Storage**: Supabase Free (`zyndrqpxhbghvjuvodhk`).
3. **Isolated LaTeX Compiler**: Render Free Docker Web Service (`careeralign-latex-compiler`, `https://careeralign-latex-compiler.onrender.com`), built from `services/latex-compiler/`.

## Required Environment Variables (Vercel)
- `NEXT_PUBLIC_APP_URL` (`https://careeralign-ai-ten.vercel.app`)
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, required for `DELETE /api/account/delete`)
- `GEMINI_API_KEY` (and optional `GEMINI_MODEL`, defaults to `gemini-3.5-flash-lite`)
- `LATEX_COMPILER_URL` (`https://careeralign-latex-compiler.onrender.com`)
- `LATEX_COMPILER_API_KEY` (must match `LATEX_COMPILER_API_KEY` on Render)
- `NEXT_PUBLIC_BILLING_ENABLED=false` (keeps free non-commercial staging mode active)

## Database Migrations & Seed Order
Execute [apply_all_safe.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/apply_all_safe.sql) (or in order: `001_initial_schema.sql` -> `002_rbac_and_soft_delete.sql` -> `003_grants.sql` -> `seed.sql` -> `NOTIFY pgrst, 'reload schema'`). It uses `IF NOT EXISTS` and `DROP ... IF EXISTS` guards so it preserves existing user data.

## Rollback Procedure
- **Vercel**: Open `Deployments` in Vercel Dashboard -> select previous `Ready` deployment -> `Instant Rollback` / `Promote`.
- **Render**: Open `Deploys` in `careeralign-latex-compiler` -> redeploy previous verified image commit.
- **Database**: Migrations are additive; never drop tables without exporting `pg_dump` backup first.
