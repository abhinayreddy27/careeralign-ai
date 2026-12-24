import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Compass,
  FileEdit,
  FileText,
  Gauge,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--background)]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-semibold text-base">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--primary)] text-[var(--primary-foreground)]">
              <Compass className="h-4 w-4" />
            </div>
            <span>CareerAlign AI</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--muted-foreground)]">
            <Link href="/templates" className="hover:text-[var(--foreground)]">
              Templates
            </Link>
            <Link href="/ats-checker" className="hover:text-[var(--foreground)]">
              ATS Checker
            </Link>
            <Link href="/latex-studio" className="hover:text-[var(--foreground)]">
              LaTeX Studio
            </Link>
            <Link href="/pricing" className="hover:text-[var(--foreground)]">
              Pricing
            </Link>
            <Link href="/help" className="hover:text-[var(--foreground)]">
              Docs
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm">
                Sign in
              </Button>
            </Link>
            <Link href="/dashboard">
              <Button size="sm">
                Open Workspace <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-6">
            <Badge variant="secondary" className="px-3 py-1">
              Visual Builder + Word Editor + LaTeX Studio in One Platform
            </Badge>
            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl leading-tight">
              Build, tailor, and verify ATS-ready resumes without switching tools.
            </h1>
            <p className="text-lg text-[var(--muted-foreground)] max-w-2xl">
              CareerAlign AI combines a structured resume builder, a rich-text Word-style
              editor, an isolated LaTeX Studio, transparent ATS scoring, and truthful
              Gemini AI optimization—built for freshers and experienced engineers alike.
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
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs text-[var(--muted-foreground)]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                No fabricated experience or skills
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                A4 &amp; US Letter PDF/DOCX/LaTeX exports
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                16+ ATS-friendly templates
              </span>
            </div>
          </div>

          {/* Realistic Resume Document Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-lg border border-[var(--border)] bg-white text-slate-900 p-6 shadow-lg">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-3">
                <div>
                  <div className="text-lg font-bold tracking-tight">AARAV SHARMA</div>
                  <div className="text-xs text-slate-600">
                    San Francisco, CA • aarav.sharma@example.com • github.com/aarav-sharma
                  </div>
                </div>
                <Badge variant="success">ATS Est: 92/100</Badge>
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
                  <div className="flex justify-between font-semibold">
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

      {/* Feature Grid */}
      <section className="border-t border-[var(--border)] bg-[var(--secondary)] py-16">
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
                title: "Truthful Gemini AI Optimizer",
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

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-8 text-sm text-[var(--muted-foreground)]">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6">
          <div>© {new Date().getFullYear()} CareerAlign AI. All rights reserved.</div>
          <div className="flex items-center gap-6">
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
