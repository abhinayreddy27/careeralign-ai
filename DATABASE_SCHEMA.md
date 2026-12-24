# Database Schema — CareerAlign AI

Defined in [001_initial_schema.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/migrations/001_initial_schema.sql).

## Tables (17 Normalized Tables)
- `profiles`: User identity, role (`user`/`admin`), tier (`free`/`pro`), `is_fresher`.
- `resume_templates`: Catalog of templates, license, attribution, Pro flag, active status.
- `resumes`: Canonical JSON `data`, `template_id`, `schema_version`, `editor_mode`, `rich_text_html`, `completeness_score`.
- `resume_versions`: Immutable versioned snapshots per resume.
- `uploaded_documents`: Metadata & extracted text for imported files.
- `latex_projects` & `latex_project_files`: Multi-file LaTeX projects and compilation logs.
- `job_descriptions`: Parsed JD metadata and raw text.
- `ats_analyses`: Historical ATS compatibility scores, weights, and reports.
- `ai_suggestions`: Side-by-side AI recommendations (`pending`/`accepted`/`rejected`).
- `cover_letters`: Saved cover letters linked to resumes/JDs.
- `interview_sessions`: Saved interview prep Q&A and STAR notes.
- `job_applications`: Application tracker with 7 statuses.
- `user_settings`: Paper size, AI consent, autosave, theme, custom ATS weights.
- `ai_usage`: Token & latency telemetry per user.
- `subscriptions`: Free/Pro subscription state and Razorpay reference.
- `audit_logs`: Security and administrative audit trail.

## Row-Level Security (RLS)
- RLS is enabled on all 17 tables.
- All user-owned tables enforce `auth.uid() = user_id`.
- Administrators cannot read private `resumes`, `resume_versions`, or `uploaded_documents` by default.
