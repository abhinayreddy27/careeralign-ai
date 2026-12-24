import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <AppShell title="Terms of Service">
      <div className="max-w-3xl space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>CareerAlign AI Terms of Service</CardTitle>
            <p className="text-xs text-[var(--muted-foreground)]">
              Last updated: December 2026 — Non-Commercial Staging Evaluation
            </p>
          </CardHeader>
          <CardContent className="space-y-5 text-sm text-[var(--muted-foreground)] leading-relaxed">
            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">1. Service Scope &amp; Staging Notice</h2>
              <p>
                CareerAlign AI provides structured resume building, rich-text editing, LaTeX
                compilation, ATS compatibility estimation, and AI-assisted writing tools. The
                current deployment operates in free non-commercial staging mode; paid
                subscriptions and live payment processing are disabled.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">2. Candidate Truthfulness</h2>
              <p>
                You are solely responsible for verifying the accuracy, completeness, and
                truthfulness of every fact, date, qualification, skill, and metric in your resume
                before submitting job applications. AI suggestions are advisory only and must be
                reviewed by you prior to acceptance.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">3. ATS Estimator Disclaimer</h2>
              <p>
                ATS compatibility scores are transparent, deterministic diagnostic estimates
                designed to highlight keyword gaps and parseability issues. They do not represent
                any employer&apos;s proprietary Applicant Tracking System and do not guarantee
                interviews or job offers.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">4. Acceptable Use &amp; Security</h2>
              <p>
                You agree not to upload malicious files, ZIP bombs, shell-escape LaTeX payloads,
                or prompt-injection attacks, and not to attempt unauthorized access to other
                users&apos; accounts or data. Automated abuse of AI or LaTeX compilation endpoints
                may be rate-limited or blocked.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">5. Third-Party Licenses</h2>
              <p>
                Third-party open-source templates (such as Jake&apos;s Resume under the MIT
                License) and embedded fonts remain subject to their respective licenses and
                attributions, which are displayed in the Template Gallery and exported LaTeX
                projects.
              </p>
            </section>

            <section className="space-y-1.5">
              <h2 className="font-semibold text-[var(--foreground)]">6. No Warranties</h2>
              <p>
                The platform is provided on an &quot;as-is&quot; and &quot;as-available&quot;
                basis without warranties of uninterrupted availability, especially on free-tier
                hosting infrastructure.
              </p>
            </section>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
