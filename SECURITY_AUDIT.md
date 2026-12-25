# Security Audit — CareerAlign AI V4

## Verified Controls (PASS)
- **Supabase RLS & Isolation**: `18/18` public tables protected by RLS policies + PostgREST role grants ([003_grants.sql](file:///c:/Users/abhinayreddy/Desktop/personal/supabase/migrations/003_grants.sql)) + privilege-escalation trigger (`002_rbac_and_soft_delete.sql`). Live two-account isolation verified on `https://careeralign-ai-ten.vercel.app/` (`02d051d`).
- **SSRF & DNS Rebinding Protection (`/api/jd/fetch-url`)**: Blocks `localhost`, `.internal`, `.local`, private IPv4/IPv6 CIDR ranges (`[::1]`, `::ffff:127.0.0.1`, `169.254.169.254`), HTTP redirects, non-HTML/text MIME types, `> 512 KB` payloads, and `> 8s` requests.
- **XSS & Prompt Injection**: [html-sanitize.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/security/html-sanitize.ts) strips executable tags/events/JS URLs on Word save & export; `sanitizeUntrustedText()` neutralizes embedded JD prompt-injection strings.
- **Private Rejection Emails**: Pasted rejection emails are stored exclusively per user scope in browser `localStorage` and are never exposed publicly or in admin metrics.
- **Account Data Export & Deletion**: Live `DELETE /api/account/delete` confirmed `HTTP 200` on both synthetic test accounts.

## Remaining Limitations & Free-Tier Privacy Constraints
- **Unpaid AI Privacy**: Unpaid Gemini API tiers should only be used with synthetic/non-confidential data; deterministic fallbacks remain available across ATS, Smart Apply, Writing Quality, Readiness Checker, Rejection Intelligence, and Interview Prep when AI consent is off or quota is exhausted.
- **Dependency Advisories**: Same compatible pins (`zod <4.6.6` via `@google/genai`, dev-only `vitest`/`tinypool`).
