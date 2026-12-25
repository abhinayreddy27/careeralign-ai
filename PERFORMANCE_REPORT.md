# Performance Report — CareerAlign AI V3

## Infrastructure & Optimizations Implemented
- **Vercel Deployment (Free Hobby)**:
  - Upload limit aligned to `4 MB` inside `/api/import` (`MAX_FILE_BYTES`) to stay safely within Vercel's `4.5 MB` serverless body limit.
  - Externalized native/heavy document packages (`pdf-parse`, `pdfjs-dist`, `mammoth`, `pdf-lib`, `@pdf-lib/fontkit`, `dejavu-fonts-ttf`) in [next.config.ts](file:///c:/Users/abhinayreddy/Desktop/personal/next.config.ts).
  - Lazy/client-loaded heavy editors (Monaco in `/latex-studio`, TipTap in `/word-editor`) and client-side ZIP packaging (`JSZip`) to minimize serverless compute.
- **Render Free LaTeX Compiler (`careeralign-latex-compiler`)**:
  - Pre-warmed Tectonic format and font caches (`lasy5`–`lasy10`, `helvet`, `lmroman*`, all standard template packages) during Docker build ([Dockerfile](file:///c:/Users/abhinayreddy/Desktop/personal/services/latex-compiler/Dockerfile)) under `USER compiler`.
  - Enforced offline cached compilation (`-C`) so runtime compiles do not incur multi-second network bundle fetches.
  - Configured Vercel proxy (`55s` timeout + `/health` wake-up ping + `502`/`503` retry) for Render Free cold-start handling.
- **Bounded Caches & Rate Limits**:
  - Per-user SHA-256 compile cache bounded to `100` entries and `10 min` TTL.
  - Per-user rate limits on `/api/ai/*`, `/api/ats/analyze`, `/api/import`, `/api/jd/fetch-url`, `/api/export`, and `/api/latex/compile`.

## Observed Timings & Constraints
- **Next.js Production Build**: `48/48` routes compiled cleanly via `next build --webpack`.
- **Playwright Full E2E Suite (`8` tests across desktop + mobile)**: Completed in `41.9s`.
- **Free-Tier Constraint**: Render Free still incurs a ~30–50s cold start when spun down from inactivity; Supabase Free SMTP throttles rapid repeat signups (`429`).
