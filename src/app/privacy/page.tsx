import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <AppShell title="Privacy Policy">
      <div className="max-w-3xl space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>CareerAlign AI Privacy Policy</CardTitle>
            <p className="text-xs text-[var(--muted-foreground)]">
              Last updated: December 2026 — Applies to the CareerAlign AI web application
            </p>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-[var(--muted-foreground)] leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">1. Information Collected</h2>
              <p>
                We collect only the information you provide directly: account credentials and
                profile metadata (such as email and display name via Supabase Authentication),
                resume content, master candidate profiles, imported documents, LaTeX source files,
                job descriptions, ATS check results, cover letters, and job application tracker
                entries.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">2. Browser-Local Storage</h2>
              <p>
                To support fast editing, autosave, and crash recovery, drafts and workspace
                preferences are cached in your browser&apos;s <code>localStorage</code> under
                account-scoped keys (or an explicit guest-mode key when unauthenticated). You can
                clear local data at any time from Settings or configure automatic local cleanup on
                sign-out.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">3. Supabase Database &amp; Storage</h2>
              <p>
                When you sign in, your workspace data is persisted in Supabase PostgreSQL tables
                protected by Row-Level Security (RLS) policies so authenticated users can access
                only their own records. Uploaded files are stored in private storage buckets and
                are not publicly listed.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">4. External AI Processing &amp; User Consent</h2>
              <p>
                Resume and job-description text is sent to an external AI provider (Google Gemini
                or OpenAI) only when you explicitly trigger an AI feature after reviewing the AI
                privacy notice. During free non-commercial staging using unpaid Gemini API tiers,
                real-user personal or confidential resume processing should remain disabled and
                only synthetic test data should be submitted.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">
                5. Data Ownership, Retention &amp; Deletion
              </h2>
              <p>
                You retain ownership of all resumes and documents you create. Resumes are private
                by default. From the Settings and Saved Resumes pages, you can export a complete
                JSON archive of your data, soft-delete and restore resumes, permanently delete
                individual records, or delete your account and associated cloud data.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">
                6. Cookies &amp; Session Management
              </h2>
              <p>
                CareerAlign AI uses essential authentication cookies and local session storage
                managed by Supabase Auth to keep you signed in, plus a theme preference key for
                light/dark mode. We do not use third-party advertising cookies or cross-site
                tracking pixels.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">
                7. Third-Party Infrastructure Providers
              </h2>
              <p>
                The application relies on third-party infrastructure to operate: Vercel (Next.js
                web hosting and serverless API routes), Supabase (authentication, PostgreSQL
                database, and private storage), Render (isolated Docker container for LaTeX
                compilation), and Google Gemini / OpenAI (optional AI suggestions when enabled).
                Each provider processes data in accordance with its own service terms and security
                controls.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
