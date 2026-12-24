# Deployment Guide — CareerAlign AI

1. **Supabase**:
   - Create a Supabase project.
   - Run `supabase/migrations/001_initial_schema.sql` in the SQL Editor.
   - Enable Email + Google OAuth providers in Authentication settings.
2. **Isolated LaTeX Compiler**:
   - Deploy `services/latex-compiler/Dockerfile` to a container host (Fly.io, Cloud Run, ECS, or VPS) with `LATEX_COMPILER_API_KEY` set.
3. **Next.js App (Vercel)**:
   - Connect repository to Vercel.
   - Configure `.env.example` variables in Vercel Project Settings.
   - Deploy (`npm run build`).
