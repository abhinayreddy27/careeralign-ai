# E2E Test Report — CareerAlign AI V4

## Local Verification Suite (`02d051d`)
- `npm.cmd run lint`: **PASS** (`0` errors, `0` warnings)
- `npm.cmd run typecheck`: **PASS** (`0` errors)
- `npm.cmd test`: **PASS** (`8/8` test files, **`39/39` tests**)
  - Added [v4-mission.test.ts](file:///c:/Users/abhinayreddy/Desktop/personal/tests/unit/v4-mission.test.ts) (`4` tests covering V4 JD classification, mismatched fresher warnings without fabrication, writing quality + recruiter review, and rejection parsing/funnel analytics).
- `npm.cmd run build`: **PASS** (`49/49` App Router pages & APIs compiled cleanly)
- `npx.cmd playwright test --retries=0`: **PASS** (`8/8` tests passed across `chromium` desktop and `mobile-chrome` in `25.1s`)

## Live Vercel Production Verification (`https://careeralign-ai-ten.vercel.app/`, commit `02d051d`)
Executed with Playwright (`channel: "chrome"`) against live Vercel + Supabase:
- **Public & SEO Routes**: `/`, `/templates`, `/pricing`, `/privacy`, `/terms`, `/help`, `/manifest.webmanifest`, `/sitemap.xml`, `/robots.txt` -> all `HTTP 200`.
- **Protected Route Guards**: `/dashboard`, `/smart-apply`, `/rejection-intelligence`, `/ats-checker`, `/builder` unauthenticated -> all `HTTP 307` redirect to `/login`.
- **Two-Account Isolation Test**:
  - Account A (`qa.v3.acctA.2026@gmail.com`) saved `"AccountA V4 Isolated Resume"`, ran full Smart Apply V4 Readiness + Recruiter Review + PDF (`passed`) + DOCX (`passed`) validation, verified single-line header badge (`17px` height), and logged `"Horizon Labs — Backend Engineer"` in Rejection Intelligence.
  - Account B (`qa.v3.acctB.2026@gmail.com`) in a clean browser context saw **zero** Account A resumes (`twoAccountIsolationPassed: true`), and executed ATS Compatibility Check on `/ats-checker` **without manually saving a resume first** (`accountBAtsNoFkError: true`, `accountBAtsParseability100: true`).
- **Account Cleanup**: Both temporary synthetic accounts deleted via `DELETE /api/account/delete` (`HTTP 200` / `200`).

## Untested Scope
- Multi-engine WebKit/Firefox E2E and separate Brave binary invocation were not run; Chrome/Chromium desktop + mobile-chrome executed cleanly.
