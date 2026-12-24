# API Documentation — CareerAlign AI

- `GET /api/health` — Returns service configuration & reachability status (`supabase`, `gemini`, `latexCompiler`, `razorpay`).
- `POST /api/import` — Multipart upload (`file`) supporting `.pdf`, `.docx`, `.tex`, `.zip`, `.json`, `.txt`, `.md`, `.html` (max 10 MB, ZIP-bomb & traversal protected). Returns extracted `ResumeData`, `uncertainFields`, and `warnings`.
- `POST /api/export` — JSON body `{ format, templateId, filename, data }`. Streams binary/text download for `pdf`, `docx`, `tex`, `zip`, `txt`, `json`, `html`, `md`.
- `POST /api/ats/analyze` — JSON body `{ resume, templateId, jobDescription?, weights?, runExtractionTest? }`. Runs deterministic ATS scoring and actual exported PDF text extraction test.
- `POST /api/ai/optimize` — Server-side Gemini optimization (`tailor_jd`, `summary`, `objective`, `bullets`, `grammar`, `projects`, `skills`, `conciseness`). Returns Zod-validated `{ suggestions, keywordSuggestions, generalNotes }`.
- `POST /api/ai/career` — Server-side Gemini endpoints for `cover_letter`, `interview_prep`, `linkedin`, and `latex_error`.
- `POST /api/latex/compile` — Validates LaTeX project files (`validateLatexProject`) and forwards to the isolated Tectonic compiler container.
- `GET /auth/callback` — Exchanges Supabase OAuth/recovery code for a session cookie.
