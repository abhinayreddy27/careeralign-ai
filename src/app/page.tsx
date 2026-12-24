import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  FileEdit,
  FileText,
  Gauge,
  LayoutGrid,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { ResumePreview } from "@/components/resume/resume-preview";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SAMPLE_EXPERIENCED_RESUME, SAMPLE_FRESHER_RESUME } from "@/lib/schema/resume";

const FEATURED_TEMPLATES = [
  {
    id: "jakes-resume",
    name: "Jake's Resume",
    role: "Software Engineers & CS Students",
    data: SAMPLE_FRESHER_RESUME,
  },
  {
    id: "harvard",
    name: "Harvard Classic",
    role: "Consulting, Finance & General",
    data: SAMPLE_EXPERIENCED_RESUME,
  },
  {
    id: "modern-minimal",
    name: "Modern Minimal",
    role: "Product, Design & Tech Leads",
    data: SAMPLE_EXPERIENCED_RESUME,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-[var(--background)] text-[var(--foreground)]">
      <PublicNavbar />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-18">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <Badge variant="secondary" className="px-3 py-1 text-xs">
                Visual Builder + Word Editor + LaTeX Studio in One Platform
              </Badge>
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl leading-[1.15]">
                Build, tailor, and verify ATS-ready resumes without switching tools.
              </h1>
              <p className="text-base sm:text-lg text-[var(--muted-foreground)] max-w-2xl leading-relaxed">
                CareerAlign AI combines a structured resume builder, a rich-text Word-style
                editor, an isolated LaTeX Studio, transparent ATS scoring, and truthful AI
                optimization—built for freshers and experienced engineers alike.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/builder">
                  <Button size="lg">
                    Start Building Resume <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/import">
                  <Button size="lg" variant="outline">
                    <Upload className="h-4 w-4" /> Import Existing Resume
                  </Button>
                </Link>
                <Link href="/ats-checker">
                  <Button size="lg" variant="secondary">
                    <Gauge className="h-4 w-4" /> Run ATS Check
                  </Button>
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-[var(--muted-foreground)]">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  No fabricated experience or skills
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  A4 &amp; US Letter PDF/DOCX/LaTeX exports
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  18 ATS-friendly templates
                </span>
              </div>
            </div>

            {/* Realistic Resume Document Preview Card */}
            <div className="lg:col-span-5">
              <div className="rounded-lg border border-[var(--border)] bg-white text-slate-900 p-5 sm:p-6 shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-3 mb-3">
                  <div>
                    <div className="text-base sm:text-lg font-bold tracking-tight">AARAV SHARMA</div>
                    <div className="text-[11px] sm:text-xs text-slate-600 break-words">
                      San Francisco, CA • aarav.sharma@example.com • github.com/aarav-sharma
                    </div>
                  </div>
                  <Badge variant="success" className="shrink-0">
                    Sample ATS Est: 92/100 (Demo)
                  </Badge>
                </div>
                <div className="space-y-3 text-[11px] leading-relaxed">
                  <div>
                    <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-0.5 mb-1">
                      Summary
                    </div>
                    <p className="text-slate-700">
                      Full-stack software engineer with 5+ years building TypeScript, Next.js,
                      and PostgreSQL systems serving 120K+ monthly active users.
                    </p>
                  </div>
                  <div>
                    <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-0.5 mb-1">
                      Experience
                    </div>
                    <div className="flex flex-wrap justify-between gap-1 font-semibold">
                      <span>CloudScale Systems — Senior Software Engineer</span>
                      <span className="text-slate-500">2022 – Present</span>
                    </div>
                    <ul className="list-disc pl-4 text-slate-700 space-y-0.5 mt-1">
                      <li>
                        Reduced PostgreSQL query latency by 48% via composite indexes and Redis caching.
                      </li>
                      <li>
                        Led migration of 14 microservices to Docker &amp; Kubernetes with 99.95% uptime.
                      </li>
                    </ul>
                  </div>
                  <div>
                    <div className="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-200 pb-0.5 mb-1">
                      Technical Skills
                    </div>
                    <p className="text-slate-700">
                      <span className="font-semibold">Languages:</span> TypeScript, Python, Go, SQL •{" "}
                      <span className="font-semibold">Cloud:</span> AWS, Docker, Kubernetes
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three-Step Workflow */}
        <section className="border-t border-[var(--border)] bg-[var(--secondary)]/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight">How CareerAlign AI works</h2>
              <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                A clear, verifiable workflow from structured candidate facts to verified document exports.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Enter Details",
                  desc: "Build from scratch in Visual Builder, import an existing PDF/DOCX/LaTeX file, or reuse your Master Candidate Profile.",
                  cta: { label: "Open Resume Builder", href: "/builder" },
                },
                {
                  step: "02",
                  title: "Match Job Description",
                  desc: "Paste any job description to extract required vs. preferred skills, run the 100-point ATS estimator, and review truthful suggestions.",
                  cta: { label: "Run ATS Checker", href: "/ats-checker" },
                },
                {
                  step: "03",
                  title: "Export Resume",
                  desc: "Switch among 18 templates without losing data and export selectable PDF, Word DOCX, LaTeX TEX/ZIP, HTML, or Markdown.",
                  cta: { label: "Browse 18 Templates", href: "/templates" },
                },
              ].map((item) => (
                <Card key={item.step} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                      Step {item.step}
                    </div>
                    <CardTitle className="text-lg">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                      {item.desc}
                    </p>
                    <Link
                      href={item.cta.href}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] hover:underline"
                    >
                      {item.cta.label} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Live Template Previews */}
        <section className="border-t border-[var(--border)] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight">
                  18 real templates rendered from your structured schema
                </h2>
                <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
                  Actual document previews generated from our template engine—no stock mockups.
                </p>
              </div>
              <Link href="/templates">
                <Button variant="outline" size="sm">
                  <LayoutGrid className="h-4 w-4" /> Explore All 18 Templates
                </Button>
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {FEATURED_TEMPLATES.map((tpl) => (
                <Card key={tpl.id} className="overflow-hidden flex flex-col">
                  <div className="relative h-64 overflow-hidden border-b border-[var(--border)] bg-slate-100 dark:bg-slate-900 p-3 flex justify-center">
                    <div className="w-[794px] origin-top scale-[0.31] sm:scale-[0.33] pointer-events-none select-none shadow-sm">
                      <ResumePreview data={tpl.data} templateId={tpl.id} />
                    </div>
                  </div>
                  <CardContent className="p-4 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{tpl.name}</div>
                      <div className="text-xs text-[var(--muted-foreground)] truncate">
                        {tpl.role}
                      </div>
                    </div>
                    <Link href={`/templates?highlight=${tpl.id}`}>
                      <Button size="sm" variant="secondary">
                        Preview
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Transparent ATS Estimator Explanation */}
        <section className="border-t border-[var(--border)] bg-[var(--secondary)]/60 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-3">
                <h2 className="text-2xl font-bold tracking-tight">
                  Transparent ATS compatibility estimator
                </h2>
                <p className="text-sm text-[var(--muted-foreground)] leading-relaxed">
                  Our ATS Checker combines deterministic token-aware keyword matching, required vs.
                  preferred qualification checks, and actual PDF/DOCX text-extraction tests across
                  five weighted categories totaling 100 points.
                </p>
                <p className="text-xs text-[var(--muted-foreground)] leading-relaxed">
                  Important: This score is an internal diagnostic estimate to help you spot missing
                  keywords and formatting issues—not an official employer-specific ATS score or a
                  guarantee of interview selection.
                </p>
              </div>
              <div className="lg:col-span-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: "Keyword Matching", pts: "30 pts" },
                    { label: "Skills Matching", pts: "25 pts" },
                    { label: "Experience & Projects", pts: "20 pts" },
                    { label: "Formatting & Parsing", pts: "15 pts" },
                    { label: "Completeness", pts: "10 pts" },
                    { label: "Configurable Rubric", pts: "100 pts" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-md border border-[var(--border)] bg-[var(--background)] p-3"
                    >
                      <div className="text-xs text-[var(--muted-foreground)]">{item.label}</div>
                      <div className="text-base font-bold mt-0.5">{item.pts}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="border-t border-[var(--border)] py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight">
                Three editing modes. One canonical resume schema.
              </h2>
              <p className="mt-2 text-sm text-[var(--muted-foreground)]">
                Switch seamlessly between structured forms, Word-style rich text, and LaTeX source
                with full version history and truthful AI assistance.
              </p>
            </div>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: FileText,
                  title: "Visual Resume Builder",
                  desc: "18 structured sections, drag-and-drop reordering, Fresher & Student mode, and instant live preview.",
                },
                {
                  icon: FileEdit,
                  title: "Word-Style Rich Text Editor",
                  desc: "TipTap-powered formatting with headings, lists, links, alignment, font controls, and DOCX export.",
                },
                {
                  icon: Code2,
                  title: "Isolated LaTeX Studio",
                  desc: "Monaco Editor with multi-file projects, PDF.js preview, and sandboxed Tectonic/TeX Live compilation.",
                },
                {
                  icon: Gauge,
                  title: "Transparent ATS Engine",
                  desc: "Configurable 100-point rubric, keyword gap detection, and real exported PDF/DOCX parseability testing.",
                },
                {
                  icon: Sparkles,
                  title: "Truthful AI Optimizer",
                  desc: "Side-by-side bullet & summary suggestions with reasoning. Never fabricates employers, skills, or metrics.",
                },
                {
                  icon: ShieldCheck,
                  title: "Privacy & Security First",
                  desc: "Row-level security, ZIP-bomb protection, prompt-injection defense, and full data export/deletion.",
                },
              ].map((f) => {
                const Icon = f.icon;
                return (
                  <Card key={f.title}>
                    <CardHeader>
                      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-[var(--accent)] text-[var(--accent-foreground)]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <CardTitle>{f.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-[var(--muted-foreground)]">{f.desc}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-8 text-sm text-[var(--muted-foreground)]">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6">
          <div>© {new Date().getFullYear()} CareerAlign AI. All rights reserved.</div>
          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/privacy" className="hover:text-[var(--foreground)]">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-[var(--foreground)]">
              Terms of Service
            </Link>
            <Link href="/help" className="hover:text-[var(--foreground)]">
              Help &amp; Docs
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
