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

CREATE POLICY "Own master profile only" ON public.master_profiles
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS trg_master_profiles_updated_at ON public.master_profiles;
CREATE TRIGGER trg_master_profiles_updated_at
  BEFORE UPDATE ON public.master_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
