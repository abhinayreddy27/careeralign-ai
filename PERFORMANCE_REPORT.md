# Performance Report — CareerAlign AI V4

## Production Optimizations
- **Vercel Serverless Bundle Tracing (`next.config.ts`)**: Added `outputFileTracingIncludes` for `pdfjs-dist`, `pdf-parse`, and `dejavu-fonts-ttf` under `/api/**/*` so server-side ATS extraction runs cleanly without fallback failures.
- **Single-Pass Bounded Execution**: Smart Apply Studio limits AI tailoring calls to 1 bounded request (default deterministic synthesis fallback when AI consent is disabled or quota exhausted) and supports immediate cancellation via `AbortController`.
- **Client-Side Kit Packaging & Deterministic Processing**: Application readiness checks, human writing quality checks, recruiter review, rejection email parsing, funnel calculations, and `JSZip` kit bundling execute locally in milliseconds with zero external API latency or cost.
- **Free-Tier Architecture**: Respects Vercel 4.5 MB limit (`4 MB` upload cap), Render Free Docker cold-start tolerances (`55s` proxy timeout + `/health` wake-up + `-C` offline cache), and per-user API rate limits.

## Latest Build & Test Metrics
- Next.js Webpack Build (`49` routes): Compiled cleanly.
- Vitest Unit Suite (`8` files, `39` tests): Completed in `8.27s`.
- Playwright E2E (`8` desktop + mobile tests): Completed in `25.1s`.
- Live Two-Account Vercel E2E (`live_v4_two_account.mjs`): Completed end-to-end in `1m 4s`.
