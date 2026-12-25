# Known Limitations — CareerAlign AI V3

1. **Scanned PDF OCR**: Image-only PDFs without embedded selectable text cannot be OCR-extracted natively; the importer warns users when extracted text is sparse.
2. **Lossless Arbitrary LaTeX Reverse Sync**: Arbitrary custom LaTeX macros edited in LaTeX Studio cannot be losslessly converted back into Visual Builder JSON; both representations are preserved independently.
3. **Offline LaTeX Compiler Package Cache (`-C`)**: Render runs Tectonic with `-C` (`--only-cached`) to prevent outbound network downloads at compile time. All packages and font sizes used by the 18 built-in templates are pre-warmed during `docker build`; custom third-party CTAN packages outside the cache require updating [Dockerfile](file:///c:/Users/abhinayreddy/Desktop/personal/services/latex-compiler/Dockerfile).
4. **Free-Tier Hosting Limits**:
   - **Render Free**: Spins down after inactivity (~30–50s cold-start delay on initial LaTeX compile).
   - **Supabase Free**: Default SMTP throttles rapid repeated signups/resets (`429`); configure custom SMTP for higher throughput.
   - **Gemini API Free Tier**: Subject to upstream quota/rate limits; real confidential user resumes must not be sent to unpaid Gemini tiers.
5. **Monetization Disabled in Staging**: `NEXT_PUBLIC_BILLING_ENABLED=false` disables paid checkout and hides Pro pricing promotions.
6. **Remaining `npm audit` Advisories**: `zod <4.6.6` (via `@google/genai`, requires breaking major upgrade to `zod@4`) and dev-only `vitest`/`tinypool`.
7. **Accessibility & Multi-Account Browser Tests**: Manual screen-reader WCAG 2.2 AA certification and live automated two-account browser-switch tests on Vercel are not yet completed.
