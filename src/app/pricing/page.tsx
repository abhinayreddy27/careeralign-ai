import { Check, Info } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function PricingPage() {
  const billingEnabled = process.env.NEXT_PUBLIC_BILLING_ENABLED === "true";

  return (
    <AppShell title={billingEnabled ? "Pricing & Plans" : "Staging Access & Usage Limits"}>
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] p-4 text-xs text-[var(--muted-foreground)] flex items-start gap-2.5">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--foreground)]" />
          <div>
            {billingEnabled ? (
              <span>
                Optional Razorpay integration for Indian users runs in test mode during
                development when configured via environment variables.
              </span>
            ) : (
              <span>
                <strong>Free Non-Commercial Staging Mode:</strong> Paid subscriptions and
                checkout are disabled during staging. All 18 resume templates, document exports,
                and deterministic ATS checks are available at no cost, subject to free-tier
                infrastructure and AI provider quotas.
              </span>
            )}
          </div>
        </div>

        <div className={billingEnabled ? "grid gap-6 md:grid-cols-2" : "grid gap-6 md:grid-cols-2"}>
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{billingEnabled ? "Free" : "Free Staging Access"}</CardTitle>
                <Badge variant="secondary">Active</Badge>
              </div>
              <CardDescription>
                {billingEnabled
                  ? "Essential resume building & ATS checks"
                  : "Non-commercial evaluation & synthetic testing"}
              </CardDescription>
              <div className="text-3xl font-bold pt-2">
                $0 <span className="text-sm font-normal text-[var(--muted-foreground)]">/ month</span>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                "All 18 ATS-friendly resume templates",
                "Visual Builder, Word Editor & LaTeX Studio",
                "Deterministic ATS compatibility estimator",
                "PDF, DOCX, LaTeX, TXT, JSON, HTML & Markdown exports",
                "AI optimization subject to provider free-tier rate limits",
              ].map((f) => (
                <div key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{f}</span>
                </div>
              ))}
            </CardContent>
            <CardFooter>
              <Link href="/dashboard" className="w-full">
                <Button variant="outline" className="w-full">
                  Open Workspace
                </Button>
              </Link>
            </CardFooter>
          </Card>

          {billingEnabled ? (
            <Card className="flex flex-col justify-between border-[var(--primary)]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Pro</CardTitle>
                  <Badge>Recommended</Badge>
                </div>
                <CardDescription>For active job seekers &amp; campus placements</CardDescription>
                <div className="text-3xl font-bold pt-2">
                  ₹499 <span className="text-sm font-normal text-[var(--muted-foreground)]">/ month (or $9/mo)</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {[
                  "Everything in Free",
                  "Executive, Academic CV & Data Scientist Pro templates",
                  "Higher daily AI tailoring quota",
                  "Cover Letter & Interview Prep sessions",
                  "Priority LaTeX compilation queue",
                ].map((f) => (
                  <div key={f} className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{f}</span>
                  </div>
                ))}
              </CardContent>
              <CardFooter>
                <Button className="w-full" disabled>
                  Checkout Disabled (Test Mode)
                </Button>
              </CardFooter>
            </Card>
          ) : (
            <Card className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Honest Staging Quotas</CardTitle>
                  <Badge variant="outline">Free Infrastructure</Badge>
                </div>
                <CardDescription>
                  Transparent limits while hosted on free-tier services
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm text-[var(--muted-foreground)]">
                <p>
                  • <strong className="text-[var(--foreground)]">AI Usage:</strong> Not unlimited;
                  requests are capped per user/IP and bounded by upstream Gemini/OpenAI free-tier
                  quotas.
                </p>
                <p>
                  • <strong className="text-[var(--foreground)]">Staging AI Policy:</strong>{" "}
                  Real-user personal/confidential resume processing via unpaid AI tiers should stay
                  disabled; use synthetic data for AI testing.
                </p>
                <p>
                  • <strong className="text-[var(--foreground)]">LaTeX Compiler:</strong> Hosted on
                  Render Free, so initial compiles after inactivity may experience a 30–60s cold
                  start.
                </p>
                <p>
                  • <strong className="text-[var(--foreground)]">File Uploads:</strong> Direct
                  uploads are bounded to fit Vercel&apos;s 4.5 MB request limit.
                </p>
              </CardContent>
              <CardFooter>
                <Link href="/help" className="w-full">
                  <Button variant="secondary" className="w-full">
                    Read Staging Documentation
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          )}
        </div>
      </div>
    </AppShell>
  );
}
