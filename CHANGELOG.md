# Changelog — CareerAlign AI

## V4 — Mission Get Hired 2027 (`02d051d` + Audit Deliverables)
### Fixed
- **Live PDF Extraction & Parseability**: Preloaded `pdfjs-dist` worker (`globalThis.pdfjsWorker`), added `outputFileTracingIncludes` in `next.config.ts` for `/api/**/*`, fixed `pdfExtractedChars` fallback masking (`0` when failed/untested), and separated reading-order warnings from extraction failures. Live Vercel parseability verified at `100/100` with `2,069` PDF chars & `1,910` DOCX chars.
- **JD Parsing & Keyword Deduplication**: Added `Responsibilities` vs `Requirements` section tracking, cleaner title/employer separation, universal non-tech + tech industry/seniority/eligibility extraction, and canonical deduplication (`REST`/`rest`).
- **Smart Apply Writing & Cloud Sync Badge**: Replaced raw JD concatenation with `generateTruthfulSummaryForTarget` and fixed single-line cloud-sync status pill (`17px` height) in `AppShell`.

### Added
- **Application Readiness Checker (`evaluateApplicationReadiness`)**: 8-check pre-generation eligibility evaluation (`met`, `unmet`, `missing_info`, `unclear`) with factual evidence.
- **Human Writing Quality & Candidate-Side Recruiter Review (`v4-engines.ts`)**: Detects AI clichés, buzzwords, repeated verbs/skills, and length issues; applies safe punctuation/dedup fixes; provides practical recruiter strengths/weaknesses/questions.
- **15-Step Smart Apply Agent (`/smart-apply`)**: Integrated JD analysis, readiness, recommended template selection, baseline + revalidated PDF/DOCX extraction, diff review with fact sources & undo, 12-file Kit ZIP, cancellation, and tracker saving.
- **Rejection Intelligence Center (`/rejection-intelligence`)**: Rejection email parser distinguishing generic templates from explicit reasons, 8 outcome stages, missing-skill pattern loop, and Dashboard Career Application Funnel (`Applications -> Shortlists -> Assessments -> Interviews -> Offers`).
- **Master Profile & Interview Prep Extensions**: Added `careerPreferences` (work authorization, locations, backlogs, arrangement) + `factSources` verification status; added Coding/SQL practice focus modes, deterministic offline fallback, and Mock Text Interview STAR evaluator.
