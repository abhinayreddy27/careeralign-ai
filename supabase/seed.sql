-- CareerAlign AI — Seed Data for public.resume_templates (18 Templates)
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
  ('experienced-pro', 'Experienced Professional Resume', 'Leadership & Modern', 'Balanced multi-role format for 4–12 years of industry experience and cross-functional impact.', true, false, true, 'MIT', 'CareerAlign AI', NULL, '{"accentColor":"#1e293b","headerAlignment":"left"}'::jsonb),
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
