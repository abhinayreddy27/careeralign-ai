# Known Limitations — CareerAlign AI V4

1. **Scanned PDF OCR**: Image-only PDFs without embedded selectable text cannot be OCR-parsed natively; `/api/import` warns the user instead.
2. **Lossless Arbitrary LaTeX -> JSON Reverse Sync**: Custom LaTeX macros authored in LaTeX Studio cannot always be losslessly converted back into structured Visual Builder JSON; both representations are preserved separately.
3. **Offline LaTeX Package Cache (`-C`)**: Render runs Tectonic with `-C` (`--only-cached`). Standard packages and fonts for all 18 templates are pre-warmed during `docker build`; uncommon external CTAN packages require adding them to [Dockerfile](file:///c:/Users/abhinayreddy/Desktop/personal/services/latex-compiler/Dockerfile).
4. **Free-Tier Hosting Limits**:
   - **Render Free**: ~30–50s cold-start delay after inactivity.
   - **Supabase Free**: Built-in SMTP rate-limits rapid repeated signups/resets (`429`); configure custom SMTP before scaling onboarding.
   - **Unpaid Gemini API**: Subject to provider quotas; keep confidential real-user personal resumes disabled on unpaid AI tiers (use deterministic engines or synthetic test data).
5. **Monetization Disabled in Staging**: `NEXT_PUBLIC_BILLING_ENABLED=false` hides/disables paid checkout.
6. **Optional Voice Features**: Interview Prep offers mock text evaluation; speech/voice interview mode is not included due to zero-cost browser/provider constraints.
7. **Feedback Persistence Without Service Role Key**: `POST /api/feedback` always returns redacted payloads and client receipts; writing server-side `audit_logs` records requires `SUPABASE_SERVICE_ROLE_KEY` in the runtime environment.
8. **Manual Screen-Reader & Authenticated Live Brave Session (`75dcb43`)**: Formal NVDA/JAWS WCAG 2.2 AA audit, WebKit E2E, and authenticated live Brave run on `75dcb43` remain pending interactive login / external browser sessions.
