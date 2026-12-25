# Changelog — CareerAlign AI

## V4 Final Quality Gate (`c9618db` + Unified Skill Matcher)
### Fixed
- **Unified Skill Matching (`src/lib/ats/skill-matcher.ts`)**: Created a single canonical evidence-based matcher (`evaluateSkillsWithEvidence`, `matchSkillWithEvidence`, `termMatchesWithSynonyms`) shared across `analyzeResumeAts`, `evaluateApplicationReadiness`, `jd-parser.ts`, `generateTruthfulSummaryForTarget`, and `Smart Apply Studio`, eliminating the inconsistency where `REST` matched in ATS via `RESTful` work-experience evidence while appearing missing in Application Readiness Checker. Added verified source attribution across Skills, Work Experience, Internships, and Projects.
- **AI Provider & Route Alignment**: Extracted `parseAndValidateAiJson` and `classifyProviderError` (`429` quota, `504` timeout, `502` malformed/non-JSON/schema-invalid) in `src/lib/ai/provider.ts`; aligned `/api/ai/optimize` (`jd_tailor` & `tailor_jd`), `smart-apply/page.tsx`, and `/api/ai/career` (`coding` & `sql` interview focus modes).
- **Cloud Sync & Account Scoping**: Wired `upsertResumeToCloud` on AI Optimizer accept/undo; scoped local `profile` and `feedback` keys per account in `workspace-store.ts` and `profile/page.tsx`.
- **JD CGPA Cutoff Parsing**: Added prefix CGPA/GPA extraction (`Minimum 7.5 CGPA`) in `src/lib/ats/jd-parser.ts` so readiness checks accurately flag unmet thresholds.
- **Deterministic Fallbacks**: Added truthful grounded fallbacks on quota/provider errors in `cover-letter/page.tsx` and `linkedin-optimizer/page.tsx`.

### Added
- **Privacy-Preserving Feedback System**: Added `src/lib/security/pii-redaction.ts`, `POST /api/feedback`, and `src/components/support/feedback-form.tsx` in `/help` to automatically redact emails, phones, Bearer/API keys, and URL tokens.
- **Multi-Persona Quality Gate Benchmark & CI**: Added `.github/workflows/ci.yml` and `tests/unit/final-quality-gate.test.ts` (6 personas across tech/finance/fresher/backlog/career-gap/ambiguous JDs).

## V4 — Mission Get Hired 2027 (`02d051d`)
### Fixed
- **Live PDF Extraction & Parseability**: Preloaded `pdfjs-dist` worker (`globalThis.pdfjsWorker`), added `outputFileTracingIncludes` in `next.config.ts` for `/api/**/*`, fixed `pdfExtractedChars` fallback masking (`0` when failed/untested), and separated reading-order warnings from extraction failures.
- **JD Parsing & Keyword Deduplication**: Added `Responsibilities` vs `Requirements` section tracking, cleaner title/employer separation, universal non-tech + tech industry/seniority/eligibility extraction, and canonical deduplication (`REST`/`rest`).
- **Smart Apply Writing & Cloud Sync Badge**: Replaced raw JD concatenation with `generateTruthfulSummaryForTarget` and fixed single-line cloud-sync status pill in `AppShell`.

### Added
- **Application Readiness Checker (`evaluateApplicationReadiness`)**, **Human Writing Quality & Candidate-Side Recruiter Review (`v4-engines.ts`)**, **15-Step Smart Apply Agent (`/smart-apply`)**, and **Rejection Intelligence Center (`/rejection-intelligence`)**.
