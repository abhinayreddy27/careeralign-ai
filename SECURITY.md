# Security Architecture — CareerAlign AI

- **Authentication & Authorization**: Supabase Auth + Next.js middleware + PostgreSQL RLS (`auth.uid() = user_id` on all user tables).
- **Secret Isolation**: `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `LATEX_COMPILER_API_KEY`, and `RAZORPAY_KEY_SECRET` are server-only.
- **Upload Security**: 10 MB upload limit, strict extension whitelist, ZIP-slip path traversal rejection, and 15 MB / 60-entry ZIP-bomb protection.
- **Prompt Injection Defense**: `sanitizeUntrustedText` strips instruction-override attempts from JDs before ATS/AI processing.
- **LaTeX Sandboxing**: Dangerous primitives blocked prior to forwarding to the isolated Tectonic container.
- **HTTP Security Headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.
