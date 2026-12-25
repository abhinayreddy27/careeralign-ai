# Rejection Analytics Validation Report — CareerAlign AI V4

## Module: [rejection-intelligence/page.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/app/rejection-intelligence/page.tsx) & [v4-engines.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/career/v4-engines.ts)
- **Email Extraction (`parseRejectionEmail`)**:
  - Extracts employer, job title, explicit dates, recruitment stage (`no_response`, `rejected_before_interview`, `assessment_invitation`, `assessment_unsuccessful`, `interview_invitation`, `interview_unsuccessful`, `offer`, `withdrawn`), and explicit reasons when stated.
  - Marks generic templates (`isGenericTemplate: true`) honestly without fabricating specific recruiter feedback (`"Generic employer message — no specific rejection reason was disclosed."`).
- **Pattern & Funnel Analytics (`analyzeRejectionPatterns`, `computeApplicationFunnel`)**:
  - Guards against small-sample overclaiming (`< 3` records flags `"Insufficient data"` and states correlation does not imply causation).
  - Handles zero-application state cleanly (`0` counts, `null` percentages) on the Dashboard Career Application Funnel.

## Verification Status: **PASS**
- Unit tested in [v4-mission.test.ts](file:///c:/Users/abhinayreddy/Desktop/personal/tests/unit/v4-mission.test.ts).
- Live E2E tested locally (`smoke.spec.ts`) and against deployed `/rejection-intelligence` on Vercel (`02d051d`) with `"Horizon Labs — Backend Engineer"` parsed and logged accurately.
