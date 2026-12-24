# CareerAlign AI — Zero-Cost Non-Commercial Staging Deployment Guide

This guide deploys CareerAlign AI at **$0/month** using free tiers only, without purchasing domains, paid plans, or paid APIs.

## Free-Tier Stack & Constraints
| Service | Purpose | Free-Tier Constraints |
|---|---|---|
| **GitHub Free** | Source control | Never commit `.env`, `.env.local`, or API keys |
| **Vercel Hobby** | Next.js frontend & API routes | 4.5 MB request body limit (upload limit enforced at 4 MB), 10s–60s serverless timeout |
| **Supabase Free** | PostgreSQL, Auth, Private Storage | 500 MB database, pauses after 7 days of inactivity, 50,000 MAU |
| **Render Free** | Isolated Docker LaTeX compiler | Spins down after 15 min idle; cold start takes ~30–50s (handled by 55s timeout + wake-up ping + retry) |
| **Gemini Free Quota** | AI testing | **Synthetic test data only**; real personal resume AI processing is disabled until a privacy-compliant paid tier is configured |

---

## Step 1: GitHub Free
1. Create a new repository on [GitHub](https://github.com/new) (e.g. `careeralign-ai`).
2. Push your project from `c:\Users\abhinayreddy\Desktop\personal` (verify `.gitignore` excludes `.env*`, `node_modules/`, `.next/`).

## Step 2: Supabase Free (Database, Auth & RLS)
1. Create a new project on [Supabase](https://supabase.com) (Free plan).
2. Open **SQL Editor** and execute these 3 files in exact order:
   1. `supabase/migrations/001_initial_schema.sql`
   2. `supabase/migrations/002_rbac_and_soft_delete.sql`
   3. `supabase/seed.sql` (seeds all 18 `resume_templates` required by `resumes.template_id` FK)
3. Go to **Authentication → URL Configuration**:
   - Site URL: `https://<your-vercel-app>.vercel.app`
   - Redirect URLs: `http://localhost:3000/auth/callback`, `https://<your-vercel-app>.vercel.app/auth/callback`
4. Copy **Project URL**, **anon public key**, and **service_role key** (Project Settings → API).

## Step 3: Render Free (Isolated Docker LaTeX Compiler)
1. On [Render](https://render.com), click **New → Blueprint** and select your GitHub repository.
2. Render automatically reads `render.yaml` and builds `services/latex-compiler/Dockerfile` with `LATEX_COMPILER_API_KEY` auto-generated.
3. Wait for the first build to pass `/health` (`{"status":"ok","compiler":"tectonic"}`).
4. Copy the Render service URL (e.g. `https://careeralign-latex-compiler.onrender.com`) and the generated `LATEX_COMPILER_API_KEY`.

## Step 4: Gemini Free Quota (Synthetic Test Data Only)
1. Create a free API key in [Google AI Studio](https://aistudio.google.com).
2. **Staging Privacy Rule**: Use only synthetic resumes (e.g., the built-in sample resumes) when testing Gemini free-tier endpoints.

## Step 5: Vercel Hobby (Next.js App)
1. On [Vercel](https://vercel.com), click **Add New → Project** and import your GitHub repository.
2. Add these **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL` = `https://<your-vercel-app>.vercel.app`
   - `NEXT_PUBLIC_SUPABASE_URL` = *(from Step 2)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(from Step 2)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(from Step 2)*
   - `AI_PROVIDER` = `gemini`
   - `GEMINI_API_KEY` = *(from Step 4)*
   - `AI_SYNTHETIC_ONLY` = `true`
   - `LATEX_COMPILER_URL` = *(from Step 3)*
   - `LATEX_COMPILER_API_KEY` = *(from Step 3)*
   - `NEXT_PUBLIC_RAZORPAY_ENABLED` = `false`
   - `MAX_UPLOAD_SIZE_MB` = `4`
   - *(Do NOT set `ALLOW_GUEST_MODE=true` in production so authentication is strictly enforced.)*
3. Deploy!

## Step 6: Post-Deployment Staging Verification
1. Visit `/api/health` and confirm `supabase: "configured"`, `gemini: "configured"`, `razorpay: "disabled"`.
2. Register two separate test accounts (User A & User B) and verify cross-account isolation, soft deletion/restoration, Word Editor cloud save, PDF/DOCX/LaTeX exports, and Render cold-start compilation.
