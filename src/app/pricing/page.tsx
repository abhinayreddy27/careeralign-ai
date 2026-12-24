import { Check } from "lucide-react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function PricingPage() {
  return (
    <AppShell title="Pricing & Plans">
      <div className="space-y-6 max-w-4xl">
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] p-3 text-xs text-[var(--muted-foreground)]">
          Note: Optional Razorpay integration for Indian users runs in test mode during
          development when configured via environment variables. No live charges are processed.
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Free</CardTitle>
                <Badge variant="secondary">Current Default</Badge>
              </div>
              <CardDescription>Essential resume building &amp; ATS checks</CardDescription>
              <div className="text-3xl font-bold pt-2">$0 <span className="text-sm font-normal text-[var(--muted-foreground)]">/ month</span></div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {[
                "Core ATS-friendly resume templates",
                "Visual Builder, Word Editor & LaTeX Studio",
                "Deterministic ATS compatibility checker",
                "PDF, DOCX, LaTeX, TXT, JSON, HTML & MD exports",
                "Up to 15 daily AI optimization requests",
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
                  Continue with Free
                </Button>
              </Link>
            </CardFooter>
          </Card>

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
                "Up to 200 daily Gemini AI tailoring requests",
                "Unlimited Cover Letter & Interview Prep sessions",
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
                Payments Disabled (Non-Commercial Staging)
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
