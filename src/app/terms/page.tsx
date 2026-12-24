import { AppShell } from "@/components/layout/app-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <AppShell title="Terms of Service">
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>CareerAlign AI Terms of Service</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[var(--muted-foreground)]">
          <p>
            CareerAlign AI provides resume creation, formatting, ATS estimation, and AI-assisted
            writing tools. You are solely responsible for verifying the accuracy and truthfulness
            of all information on your resume before submitting job applications.
          </p>
          <p>
            ATS compatibility scores are heuristic estimates and do not represent any specific
            employer&apos;s proprietary tracking system or guarantee interview selection.
          </p>
          <p>
            Third-party open-source templates (such as Jake&apos;s Resume under the MIT License)
            remain subject to their respective open-source licenses and attributions.
          </p>
        </CardContent>
      </Card>
    </AppShell>
  );
}
