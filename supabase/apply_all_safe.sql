-- CareerAlign AI — Idempotent Consolidated Schema + RBAC + Seed (Safe for Existing Data)
-- Generated from 001_initial_schema.sql, 002_rbac_and_soft_delete.sql, and seed.sql

-- CareerAlign AI â€” Initial PostgreSQL Schema & Row-Level Security
-- Migration: 001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  headline TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro')),
  is_fresher BOOLEAN NOT NULL DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, plan, status)
  VALUES (NEW.id, 'free', 'active')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS on_auth_user_created ON public.handle_new_user();;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. resume_templates
CREATE TABLE IF NOT EXISTS public.resume_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  is_ats_friendly BOOLEAN NOT NULL DEFAULT true,
  is_pro BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  license_name TEXT NOT NULL DEFAULT 'MIT',
  attribution TEXT NOT NULL DEFAULT 'CareerAlign AI',
  source_url TEXT,
  default_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. resumes
CREATE TABLE IF NOT EXISTS public.resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'Untitled Resume',
  template_id TEXT NOT NULL DEFAULT 'traditional-ats' REFERENCES public.resume_templates(id) ON DELETE RESTRICT,
  schema_version INTEGER NOT NULL DEFAULT 1,
  editor_mode TEXT NOT NULL DEFAULT 'visual' CHECK (editor_mode IN ('visual', 'word', 'latex')),
  is_fresher_mode BOOLEAN NOT NULL DEFAULT false,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  is_public BOOLEAN NOT NULL DEFAULT false,
  share_slug TEXT UNIQUE,
  completeness_score INTEGER NOT NULL DEFAULT 0 CHECK (completeness_score >= 0 AND completeness_score <= 100),
  data JSONB NOT NULL,
  rich_text_html TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_resumes_user_id ON public.resumes(user_id);
CREATE INDEX idx_resumes_updated_at ON public.resumes(updated_at DESC);

DROP TRIGGER IF EXISTS trg_resumes_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_resumes_updated_at
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. resume_versions
CREATE TABLE IF NOT EXISTS public.resume_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resume_id UUID NOT NULL REFERENCES public.resumes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  template_id TEXT NOT NULL,
  data JSONB NOT NULL,
  rich_text_html TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(resume_id, version_number)
);

CREATE INDEX idx_resume_versions_resume_id ON public.resume_versions(resume_id, version_number DESC);

-- 5. uploaded_documents
CREATE TABLE IF NOT EXISTS public.uploaded_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
  storage_path TEXT NOT NULL,
  extraction_status TEXT NOT NULL DEFAULT 'pending' CHECK (extraction_status IN ('pending', 'completed', 'partial', 'failed')),
  extracted_text TEXT,
  warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_uploaded_documents_user_id ON public.uploaded_documents(user_id);

-- 6. latex_projects
CREATE TABLE IF NOT EXISTS public.latex_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  name TEXT NOT NULL DEFAULT 'Resume LaTeX Project',
  entry_file TEXT NOT NULL DEFAULT 'main.tex',
  compiler TEXT NOT NULL DEFAULT 'tectonic' CHECK (compiler IN ('tectonic', 'pdflatex', 'xelatex')),
  last_compile_status TEXT CHECK (last_compile_status IN ('success', 'error', 'pending')),
  last_compile_log TEXT,
  last_compiled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_latex_projects_user_id ON public.latex_projects(user_id);

DROP TRIGGER IF EXISTS trg_latex_projects_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_latex_projects_updated_at
  BEFORE UPDATE ON public.latex_projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. latex_project_files
CREATE TABLE IF NOT EXISTS public.latex_project_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.latex_projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  is_binary BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, file_path)
);

DROP TRIGGER IF EXISTS trg_latex_project_files_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_latex_project_files_updated_at
  BEFORE UPDATE ON public.latex_project_files
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 8. job_descriptions
CREATE TABLE IF NOT EXISTS public.job_descriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_title TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  raw_text TEXT NOT NULL,
  parsed_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_job_descriptions_user_id ON public.job_descriptions(user_id);

DROP TRIGGER IF EXISTS trg_job_descriptions_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_job_descriptions_updated_at
  BEFORE UPDATE ON public.job_descriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. ats_analyses
CREATE TABLE IF NOT EXISTS public.ats_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_description_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  overall_score INTEGER NOT NULL CHECK (overall_score >= 0 AND overall_score <= 100),
  general_quality_score INTEGER NOT NULL CHECK (general_quality_score >= 0 AND general_quality_score <= 100),
  weights JSONB NOT NULL,
  category_scores JSONB NOT NULL,
  report JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ats_analyses_user_id ON public.ats_analyses(user_id, created_at DESC);

-- 10. ai_suggestions
CREATE TABLE IF NOT EXISTS public.ai_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE CASCADE,
  job_description_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  suggestion_type TEXT NOT NULL,
  target_section TEXT NOT NULL,
  original_text TEXT NOT NULL,
  suggested_text TEXT NOT NULL,
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_suggestions_resume_id ON public.ai_suggestions(resume_id);

DROP TRIGGER IF EXISTS trg_ai_suggestions_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_ai_suggestions_updated_at
  BEFORE UPDATE ON public.ai_suggestions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 11. cover_letters
CREATE TABLE IF NOT EXISTS public.cover_letters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_description_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  company_name TEXT NOT NULL DEFAULT '',
  job_title TEXT NOT NULL DEFAULT '',
  hiring_manager TEXT NOT NULL DEFAULT 'Hiring Manager',
  tone TEXT NOT NULL DEFAULT 'professional',
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cover_letters_user_id ON public.cover_letters(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_cover_letters_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_cover_letters_updated_at
  BEFORE UPDATE ON public.cover_letters
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 12. interview_sessions
CREATE TABLE IF NOT EXISTS public.interview_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  job_description_id UUID REFERENCES public.job_descriptions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_interview_sessions_user_id ON public.interview_sessions(user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_interview_sessions_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_interview_sessions_updated_at
  BEFORE UPDATE ON public.interview_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 13. job_applications
CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  cover_letter_id UUID REFERENCES public.cover_letters(id) ON DELETE SET NULL,
  company TEXT NOT NULL,
  job_title TEXT NOT NULL,
  job_description TEXT NOT NULL DEFAULT '',
  application_url TEXT NOT NULL DEFAULT '',
  application_date DATE,
  interview_date TIMESTAMPTZ,
  follow_up_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'interested' CHECK (
    status IN ('interested', 'preparing', 'applied', 'interview_scheduled', 'offer_received', 'rejected', 'withdrawn')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_job_applications_user_id ON public.job_applications(user_id, status);

DROP TRIGGER IF EXISTS trg_job_applications_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_job_applications_updated_at
  BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 14. user_settings
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  default_paper_size TEXT NOT NULL DEFAULT 'letter' CHECK (default_paper_size IN ('a4', 'letter')),
  ai_data_consent BOOLEAN NOT NULL DEFAULT false,
  ai_consent_at TIMESTAMPTZ,
  auto_save_enabled BOOLEAN NOT NULL DEFAULT true,
  preferred_theme TEXT NOT NULL DEFAULT 'system' CHECK (preferred_theme IN ('light', 'dark', 'system')),
  ats_weights JSONB NOT NULL DEFAULT '{"keywords":30,"skills":25,"experience":20,"formatting":15,"completeness":10}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 15. ai_usage
CREATE TABLE IF NOT EXISTS public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'success' CHECK (status IN ('success', 'error', 'rate_limited')),
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_ai_usage_user_date ON public.ai_usage(user_id, created_at DESC);

-- 16. subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trialing', 'past_due', 'canceled')),
  provider TEXT NOT NULL DEFAULT 'none' CHECK (provider IN ('none', 'razorpay')),
  provider_subscription_id TEXT,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.set_updated_at();;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 17. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_id ON public.audit_logs(user_id);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resume_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploaded_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.latex_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.latex_project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_descriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ats_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cover_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper to check admin role without exposing private resume data
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Templates: readable by everyone (public catalog), writable only by admins
DROP POLICY IF EXISTS "Templates are viewable by everyone" ON public.resume_templates;
CREATE POLICY "Templates are viewable by everyone" ON public.resume_templates
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "Admins manage templates" ON public.resume_templates;
CREATE POLICY "Admins manage templates" ON public.resume_templates
  FOR ALL USING (public.is_admin());

-- Profiles: users own their profile; admins can list metadata
DROP POLICY IF EXISTS "Users view own profile" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Strict user ownership policies (admins CANNOT read private resume content by default)
DROP POLICY IF EXISTS "Own resumes only" ON public.resumes;
CREATE POLICY "Own resumes only" ON public.resumes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own resume versions only" ON public.resume_versions;
CREATE POLICY "Own resume versions only" ON public.resume_versions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own uploaded documents only" ON public.uploaded_documents;
CREATE POLICY "Own uploaded documents only" ON public.uploaded_documents
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own latex projects only" ON public.latex_projects;
CREATE POLICY "Own latex projects only" ON public.latex_projects
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own latex project files only" ON public.latex_project_files;
CREATE POLICY "Own latex project files only" ON public.latex_project_files
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own job descriptions only" ON public.job_descriptions;
CREATE POLICY "Own job descriptions only" ON public.job_descriptions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own ats analyses only" ON public.ats_analyses;
CREATE POLICY "Own ats analyses only" ON public.ats_analyses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own ai suggestions only" ON public.ai_suggestions;
CREATE POLICY "Own ai suggestions only" ON public.ai_suggestions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own cover letters only" ON public.cover_letters;
CREATE POLICY "Own cover letters only" ON public.cover_letters
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own interview sessions only" ON public.interview_sessions;
CREATE POLICY "Own interview sessions only" ON public.interview_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own job applications only" ON public.job_applications;
CREATE POLICY "Own job applications only" ON public.job_applications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own user settings only" ON public.user_settings;
CREATE POLICY "Own user settings only" ON public.user_settings
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own ai usage or admin" ON public.ai_usage;
CREATE POLICY "Own ai usage or admin" ON public.ai_usage
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Insert own ai usage" ON public.ai_usage;
CREATE POLICY "Insert own ai usage" ON public.ai_usage
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Own subscription or admin" ON public.subscriptions;
CREATE POLICY "Own subscription or admin" ON public.subscriptions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Own audit logs or admin" ON public.audit_logs;
CREATE POLICY "Own audit logs or admin" ON public.audit_logs
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());


-- Migration: 002_rbac_and_soft_delete.sql
-- Fixes profile privilege escalation, adds soft-delete support on resumes, and adds master_profiles table.

-- 1. Prevent ordinary users from modifying their own role or tier
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.role IS DISTINCT FROM OLD.role OR NEW.tier IS DISTINCT FROM OLD.tier) THEN
    IF COALESCE(current_setting('request.jwt.claim.role', true), '') <> 'service_role'
       AND auth.role() <> 'service_role' THEN
      RAISE EXCEPTION 'Forbidden: role and tier cannot be modified by ordinary users.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 2. Add soft-deletion column to resumes
ALTER TABLE public.resumes
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_resumes_deleted_at ON public.resumes(user_id, deleted_at);

-- 3. Add master_profiles table for per-user verified candidate facts
CREATE TABLE IF NOT EXISTS public.master_profiles (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  version INTEGER NOT NULL DEFAULT 1,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.master_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Own master profile only" ON public.master_profiles;
CREATE POLICY "Own master profile only" ON public.master_profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS trg_master_profiles_updated_at ON public.master_profiles;
CREATE TRIGGER trg_master_profiles_updated_at
  BEFORE UPDATE ON public.master_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- CareerAlign AI â€” Seed Data for public.resume_templates (18 Templates)
-- Run after 001_initial_schema.sql and 002_rbac_and_soft_delete.sql

INSERT INTO public.resume_templates (id, name, category, description, is_ats_friendly, is_pro, is_active, license_name, attribution, source_url, default_config)
VALUES
  ('traditional-ats', 'Traditional ATS Resume', 'ATS Classic', 'Default single-column ATS-optimized layout with clean hierarchy and zero parsing traps.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0f172a","headerAlignment":"center"}'::jsonb),
  ('jakes-resume', 'Jake''s Resume (Original)', 'Engineering & Tech', 'Classic single-page LaTeX-inspired engineering resume with tight spacing and crisp rules.', true, false, true, 'MIT', 'Jake Gutierrez (github.com/jakegut/resume)', 'https://github.com/jakegut/resume', '{"accentColor":"#111827","headerAlignment":"center"}'::jsonb),
  ('jakes-fresher', 'Jake-Style Fresher Resume', 'Fresher & Academic', 'Adapted from Jake''s Resume prioritizing education, coursework, internships, and projects.', true, false, true, 'MIT', 'Inspired by Jake Gutierrez (github.com/jakegut/resume)', 'https://github.com/jakegut/resume', '{"accentColor":"#1e293b","headerAlignment":"center"}'::jsonb),
  ('harvard-style', 'Harvard-Style Resume', 'ATS Classic', 'Traditional academic and consulting format with centered header and clean chronological sections.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e293b","headerAlignment":"center"}'::jsonb),
  ('software-developer', 'Software Developer Resume', 'Engineering & Tech', 'Highlights technical stack, production impact metrics, and GitHub/open-source projects.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e3a8a","headerAlignment":"left"}'::jsonb),
  ('cybersecurity', 'Cybersecurity Resume', 'Data & Security', 'Emphasizes security certifications, compliance, threat detection, and incident response.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0f766e","headerAlignment":"left"}'::jsonb),
  ('cloud-engineer', 'Cloud Engineer Resume', 'Engineering & Tech', 'Designed for AWS/GCP/Azure architects, IaC, reliability, and cost-optimization achievements.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0369a1","headerAlignment":"left"}'::jsonb),
  ('devops-engineer', 'DevOps Engineer Resume', 'Engineering & Tech', 'Focused on CI/CD pipelines, Kubernetes, observability, SRE SLAs, and automation.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#334155","headerAlignment":"left"}'::jsonb),
  ('data-analyst', 'Data Analyst Resume', 'Data & Security', 'Showcases SQL, BI dashboards, A/B testing, and business KPI impact.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1d4ed8","headerAlignment":"left"}'::jsonb),
  ('data-scientist', 'Data Scientist Resume', 'Data & Security', 'Structured for ML modeling, experimentation, publications, and production AI pipelines.', true, true, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#4338ca","headerAlignment":"left"}'::jsonb),
  ('indian-fresher', 'Indian Engineering Fresher Resume', 'Fresher & Academic', 'Tailored for B.Tech/B.E./M.Tech campus placements with CGPA, academic projects, hackathons, and internships.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e3a8a","headerAlignment":"center"}'::jsonb),
  ('internship', 'Internship Resume', 'Fresher & Academic', 'Compact student format highlighting coursework, technical skills, and hands-on projects.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0f172a","headerAlignment":"center"}'::jsonb),
  ('experienced-pro', 'Experienced Professional Resume', 'Leadership & Modern', 'Balanced multi-role format for 4â€“12 years of industry experience and cross-functional impact.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e293b","headerAlignment":"left"}'::jsonb),
  ('academic-cv', 'Academic CV', 'Fresher & Academic', 'Multi-page scholarly CV emphasizing education, publications, research, teaching, and grants.', true, true, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#111827","headerAlignment":"center"}'::jsonb),
  ('modern-minimal', 'Modern Minimal Resume', 'Leadership & Modern', 'Clean whitespace-driven typography with subtle accent rules while remaining 100% ATS-parseable.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#2563eb","headerAlignment":"left"}'::jsonb),
  ('executive', 'Executive Resume', 'Leadership & Modern', 'Authoritative layout for VP, Director, and Principal roles focusing on P&L, strategy, and org scale.', true, true, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0f172a","headerAlignment":"left"}'::jsonb),
  ('international-cv', 'International CV (Europe / UK / APAC)', 'Fresher & Academic', 'Structured multi-page international CV supporting A4 paper, languages, publications, and international phone/date formats.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e3a8a","headerAlignment":"left"}'::jsonb),
  ('biodata-format', 'Structured Biodata / Campus Profile', 'Fresher & Academic', 'Formal South Asian / campus placement biodata layout with education, CGPA, languages, and personal details.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#0f172a","headerAlignment":"center"}'::jsonb)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  description = EXCLUDED.description,
  is_ats_friendly = EXCLUDED.is_ats_friendly,
  is_pro = EXCLUDED.is_pro,
  is_active = EXCLUDED.is_active,
  license_name = EXCLUDED.license_name,
  attribution = EXCLUDED.attribution,
  source_url = EXCLUDED.source_url,
  default_config = EXCLUDED.default_config,
  updated_at = NOW();


-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';


-- Backfill profiles for any existing auth.users
INSERT INTO public.profiles (id, email, full_name)
SELECT id, email, COALESCE(raw_user_meta_data->>'full_name', '')
FROM auth.users
ON CONFLICT (id) DO NOTHING;
NOTIFY pgrst, 'reload schema';


-- Migration 003: PostgREST grants
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT ON public.resume_templates TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
NOTIFY pgrst, 'reload schema';

