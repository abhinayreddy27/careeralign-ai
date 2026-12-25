# Security Audit — CareerAlign AI V3

## Controls Verified (PASS)
- **Authentication & Authorization**: Protected routes in [middleware.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/middleware.ts) (`307` redirect to `/login`) and server-side `getAuthContext()` / `requireAdminContext()` in [guards.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/auth/guards.ts) across all API routes.
- **Privilege Escalation Guard**: Trigger `trg_prevent_profile_privilege_escalation` prevents users from elevating `role` or `tier`.
- **SSRF Protection (`/api/jd/fetch-url`)**: [sanitize.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/security/sanitize.ts) validates `http`/`https` schemes, strips bracketed IPv6 (`[::1]`), resolves DNS A/AAAA records, blocks loopback/RFC1918/CGNAT/link-local (`169.254.169.254` metadata)/IPv4-mapped IPv6 (`::ffff:127.0.0.1`), disables HTTP redirects, enforces 512 KB cap and 8s timeout. Verified in `tests/unit/security-and-v3.test.ts`.
- **XSS Sanitization**: [html-sanitize.ts](file:///c:/Users/abhinayreddy/Desktop/personal/src/lib/security/html-sanitize.ts) strips `<script>`, `<iframe>`, `<object>`, `<embed>`, `<svg>`, `<style>`, `on*=`, and `javascript:`/`data:text/html` links on Word Editor save and `/api/export`.
- **LaTeX Compiler Isolation**: Non-root `compiler` user, blocked shell-escape/system paths (`\write18`, `\openout`, `\openin`), path traversal check, `-C` (`--only-cached`) runtime offline enforcement, 35s timeout, 10 MB output cap, `LATEX_COMPILER_API_KEY` header auth.
- **Prompt Injection Defense & Uploads**: `sanitizeUntrustedText()` filters injection payloads; `/api/import` enforces 4 MB upload limit, 60 ZIP entry cap, 15 MB uncompressed cap, and path-traversal checks.
- **Account Data Export & Deletion**: `GET /api/account/export` and `DELETE /api/account/delete` (`HTTP 200` verified live).

## Remaining Advisories / Partial Items
- **PARTIAL (`npm audit`)**: Transitive dev-only `vitest`/`tinypool` and `zod <4.6.6` (via `@google/genai`) remain pinned to compatible semver ranges without forcing breaking major upgrades.
- **STAGING RESTRICTION**: Real-user personal resumes must not be sent to unpaid Gemini free-tier quotas; unpaid AI testing should remain limited to synthetic data.
