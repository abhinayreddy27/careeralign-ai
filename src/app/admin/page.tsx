"use client";

import * as React from "react";
import { Activity, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RESUME_TEMPLATES } from "@/lib/templates/registry";

interface HealthStatus {
  status: string;
  timestamp: string;
  services: {
    supabase: string;
    gemini: string;
    latexCompiler: string;
    razorpay: string;
  };
}

export default function AdminDashboardPage() {
  const [health, setHealth] = React.useState<HealthStatus | null>(null);

  React.useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then(setHealth)
      .catch(() => {});
  }, []);

  return (
    <AppShell title="Admin & System Operations">
      <div className="space-y-6">
        <div className="rounded-md border border-[var(--border)] bg-[var(--secondary)] p-3 text-xs flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
          Privacy Guard: Row-Level Security prevents administrators from viewing private user
          resume contents by default. Only aggregate system health, templates, flags, and audit
          metadata are surfaced here.
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Supabase Auth &amp; DB</CardDescription>
              <CardTitle className="text-base">
                <Badge variant={health?.services.supabase === "configured" ? "success" : "warning"}>
                  {health?.services.supabase || "checking..."}
                </Badge>
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Gemini AI Service</CardDescription>
              <CardTitle className="text-base">
                <Badge variant={health?.services.gemini === "configured" ? "success" : "warning"}>
                  {health?.services.gemini || "checking..."}
                </Badge>
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Isolated LaTeX Compiler</CardDescription>
              <CardTitle className="text-base">
                <Badge
                  variant={health?.services.latexCompiler === "reachable" ? "success" : "warning"}
                >
                  {health?.services.latexCompiler || "checking..."}
                </Badge>
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Active Templates</CardDescription>
              <CardTitle className="text-2xl">{RESUME_TEMPLATES.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4" /> Template Catalog Registry
              </CardTitle>
            </CardHeader>
            <CardContent className="max-h-64 overflow-y-auto space-y-2 text-xs">
              {RESUME_TEMPLATES.map((t) => (
                <div key={t.id} className="flex items-center justify-between border-b border-[var(--border)] pb-1.5">
                  <span className="font-medium">{t.name}</span>
                  <div className="flex gap-1.5">
                    <Badge variant="outline">{t.licenseName}</Badge>
                    <Badge variant={t.isPro ? "secondary" : "success"}>
                      {t.isPro ? "Pro" : "Free"}
                    </Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Feature Flags &amp; Security Controls</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              {[
                { flag: "STRICT_ANTI_FABRICATION_PROMPT", status: "Enforced" },
                { flag: "ZIP_BOMB_AND_TRAVERSAL_GUARD", status: "Enforced (15MB / 60 files)" },
                { flag: "LATEX_SHELL_ESCAPE_DISABLED", status: "Enforced" },
                { flag: "SUPABASE_RLS_USER_ISOLATION", status: "Enabled in 001_initial_schema.sql" },
              ].map((item) => (
                <div
                  key={item.flag}
                  className="flex items-center justify-between rounded border border-[var(--border)] p-2"
                >
                  <span className="font-mono">{item.flag}</span>
                  <Badge variant="success">{item.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
