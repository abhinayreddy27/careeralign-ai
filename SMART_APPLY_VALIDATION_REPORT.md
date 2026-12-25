# Smart Apply Validation Report — CareerAlign AI V4

## Workflow Architecture ([smart-apply/page.tsx](file:///c:/Users/abhinayreddy/Desktop/personal/src/app/smart-apply/page.tsx))
1. **Candidate Source**: Choose saved resume or Master Candidate Profile (`factSources` & `careerPreferences`).
2. **JD Parsing**: Structured extraction (`parseJobDescription` in [jd-parser.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/ats/jd-parser.ts)) separating employer, role, industry, seniority, work mode, employment type, mandatory skills, preferred skills, responsibilities, and requirements; prompt-injection sanitized; duplicate keywords (`REST` / `rest`) deduplicated.
3. **Application Readiness Check**: Truthful 8-dimension pre-generation eligibility evaluation (`evaluateApplicationReadiness`).
4. **Template Selection**: Context-aware template recommendation (`recommendTemplateForCandidateAndJd`).
5. **Baseline + Post-Cleanup Validation**: Runs `/api/ats/analyze` with real PDF (`pdf-lib` + `DejaVu`) and DOCX (`docx`) text extraction before and after safe writing/grammar cleanup.
6. **Truthful Tailoring Diff**: Single-pass Gemini (`gemini-3.5-flash-lite` when consented) or deterministic fact-grounded synthesis (`generateTruthfulSummaryForTarget`) with fact source labels, accept/reject buttons, and undo stack.
7. **Complete Kit & Tracker Sync**: Packages `resume.pdf`, `resume.docx`, `resume.tex`, `latex-project.zip`, `cover-letter.txt`, `recruiter-outreach.txt`, `application-email.txt`, `interview-prep.md`, `skill-gap-and-roadmap.md`, `recruiter-review.md`, `final-application-report.md`, and `ats-report.json` via `JSZip`, and persists parent resume -> version -> ATS report -> Job Tracker entry cleanly.

## Live & Automated Evidence: **PASS**
- Playwright local E2E (`tests/e2e/smoke.spec.ts`): `8/8` passed.
- Unit ZIP validation (`tests/unit/security-and-v3.test.ts`): Unpacked ZIP, extracted PDF (`pdf-extract.ts`) & DOCX (`mammoth`), and verified candidate content preservation.
- Live Vercel V4 verification (`02d051d`): `smartApplyHasReadiness: true`, `smartApplyHasRecruiterReview: true`, `smartApplyPdfPassed: true`, `smartApplyDocxPassed: true`.
