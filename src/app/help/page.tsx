import { AppShell } from "@/components/layout/app-shell";
import { FeedbackForm } from "@/components/support/feedback-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HelpPage() {
  return (
    <AppShell title="Help & Documentation">
      <div className="space-y-6 max-w-3xl text-sm">
        <Card>
          <CardHeader>
            <CardTitle>Getting Started with CareerAlign AI</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-[var(--muted-foreground)]">
            <p>
              <strong>1. Visual Builder vs Word Editor vs LaTeX Studio:</strong> Use the Visual
              Builder for structured, schema-validated resumes with instant template switching.
              Use the Word Editor for freeform rich-text formatting, or LaTeX Studio for full
              source-level typesetting.
            </p>
            <p>
              <strong>2. Fresher &amp; Student Mode:</strong> Toggle Fresher Mode in the Visual
              Builder to prioritize education, coursework, academic projects, hackathons, and
              internships without requiring full-time work experience.
            </p>
            <p>
              <strong>3. Keyboard Shortcuts:</strong> Press <kbd className="rounded border px-1.5 py-0.5 text-xs">Ctrl + K</kbd> anywhere to open Command Search, and <kbd className="rounded border px-1.5 py-0.5 text-xs">Ctrl + S</kbd> in the Builder to save immediately.
            </p>
            <p>
              <strong>4. ATS Compatibility Score:</strong> Our ATS Checker combines deterministic
              keyword/skill matching with a real exported PDF text extraction test. Scores are
              transparent estimates and never guarantee employer selection.
            </p>
          </CardContent>
        </Card>
        <FeedbackForm />
      </div>
    </AppShell>
  );
}
