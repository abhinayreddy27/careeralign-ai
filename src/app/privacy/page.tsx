import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PrivacyPage() {
  return (
    <AppShell title="Privacy Policy">
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>CareerAlign AI Privacy Policy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[var(--muted-foreground)]">
          <p>
            Your resumes, cover letters, and job application records belong to you. Resumes are
            private by default and protected by PostgreSQL Row-Level Security (RLS) when
            connected to Supabase.
          </p>
          <p>
            <strong>External AI Processing:</strong> Resume text is only sent to the Google
            Gemini API when you explicitly trigger an AI optimization, cover letter, or interview
            prep request after acknowledging the AI privacy notice.
          </p>
          <p>
            <strong>Data Export &amp; Deletion:</strong> You may download a complete JSON archive
            of your data or delete your resumes, analysis history, and workspace data at any time
            from the Settings page.
          </p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
