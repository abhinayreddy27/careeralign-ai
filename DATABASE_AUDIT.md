# Database Audit — CareerAlign AI V3

## Live Supabase Project (`zyndrqpxhbghvjuvodhk`) Verification
- **Public Tables Verified**: `18` tables (`profiles`, `resume_templates`, `resumes`, `resume_versions`, `uploaded_documents`, `latex_projects`, `latex_project_files`, `job_descriptions`, `ats_analyses`, `ai_suggestions`, `cover_letters`, `interview_sessions`, `job_applications`, `user_settings`, `ai_usage`, `subscriptions`, `audit_logs`, `master_profiles`).
- **RLS Coverage**: `18/18` tables have Row-Level Security enabled (`rowsecurity = true`).
- **Template Seed Catalog**: `18/18` templates seeded in `public.resume_templates` via [seed.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/seed.sql).
- **Grants & PostgREST Permissions**: Added [003_grants.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/migrations/003_grants.sql) and applied `GRANT USAGE/SELECT/INSERT/UPDATE/DELETE` to `authenticated` (and `SELECT` on `resume_templates` to `anon, authenticated`), resolving live `42501 permission denied` errors.

## Foreign-Key & Migration Remediation
- **Fixed `ats_analyses_resume_id_fkey`**: `ensureResumePersistedToCloud` in [supabase-sync.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/store/supabase-sync.ts) upserts the parent `StoredResume` into `public.resumes` before writing any dependent record (`ats_analyses`, `resume_versions`, `job_applications`, `cover_letters`).
- **Idempotent Consolidated Script**: [apply_all_safe.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/apply_all_safe.sql) safely applies `001_initial_schema.sql`, `002_rbac_and_soft_delete.sql`, `seed.sql`, `003_grants.sql`, `auth.users` -> `profiles` backfill, and `NOTIFY pgrst, 'reload schema'` without dropping tables or erasing user data.
- **Privilege Escalation Prevention**: `prevent_profile_privilege_escalation()` trigger in `002_rbac_and_soft_delete.sql` blocks non-`service_role` modifications to `profiles.role` and `profiles.tier`.

## Classification
- Schema, Migrations, Seeds & Grants: **PASS**
- Single-Account Live Cloud CRUD & Account Deletion (`DELETE /api/account/delete`): **PASS**
- Live Two-Account Concurrent Switch in Production Browser: **NOT TESTED**
