"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Copy, Send, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { redactPii } from "@/lib/security/pii-redaction";
import { getScopedStorageKey } from "@/lib/store/workspace-store";
import { useIsHydrated } from "@/lib/hooks/use-hydrated";
import { useWorkspace } from "@/components/providers/workspace-provider";

type FeedbackCategory =
  | "bug"
  | "ats_accuracy"
  | "export_fidelity"
  | "ui_ux"
  | "feature_feedback";

interface FeedbackReceipt {
  receiptId: string;
  category: FeedbackCategory;
  pagePath: string;
  summary: string;
  details: string;
  redactedFields: string[];
  persisted: boolean;
  submittedAt: string;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: "Bug Report",
  ats_accuracy: "ATS Scoring & Parseability",
  export_fidelity: "PDF / DOCX / LaTeX Export",
  ui_ux: "UI / UX & Accessibility",
  feature_feedback: "General Product Feedback",
};

function readFeedbackReceipts(): FeedbackReceipt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getScopedStorageKey("feedback"));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveFeedbackReceipts(items: FeedbackReceipt[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getScopedStorageKey("feedback"),
      JSON.stringify(items.slice(0, 10))
    );
  } catch {
    // ignore quota errors
  }
}

function FeedbackFormContent() {
  const [category, setCategory] = React.useState<FeedbackCategory>("bug");
  const [pagePath, setPagePath] = React.useState("/help");
  const [summary, setSummary] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [receipts, setReceipts] = React.useState<FeedbackReceipt[]>(() =>
    readFeedbackReceipts()
  );

  const liveRedaction = React.useMemo(() => {
    const combined = redactPii(`${summary}\n${details}\n${pagePath}`);
    return combined.redactedFields;
  }, [summary, details, pagePath]);

  const buildClientRedactedText = () => {
    const s = redactPii(summary.trim() || "(no summary)").sanitized;
    const d = redactPii(details.trim() || "(no details)").sanitized;
    const p = redactPii(pagePath.trim() || "/help").sanitized;
    return [
      `Category: ${CATEGORY_LABELS[category]}`,
      `Route: ${p}`,
      `Summary: ${s}`,
      `Details: ${d}`,
    ].join("\n");
  };

  const handleCopyReport = async (text: string, id = "draft") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Copied PII-redacted report to clipboard.");
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      toast.error("Clipboard access was unavailable.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (summary.trim().length < 5 || details.trim().length < 10) {
      toast.error("Please provide at least a short summary (5+ chars) and details (10+ chars).");
      return;
    }

    setSubmitting(true);
    try {
      const browserInfo =
        typeof navigator !== "undefined"
          ? `${navigator.platform || "unknown"} | ${window.innerWidth}x${window.innerHeight}`
          : "";

      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          pagePath: pagePath.trim() || "/help",
          summary: summary.trim(),
          details: details.trim(),
          browserInfo,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(
          data.error ||
            (res.status === 401
              ? "Please sign in to submit server diagnostics, or use Copy Redacted Report."
              : "Could not submit feedback.")
        );
        return;
      }

      const payload = data.redactedPayload as FeedbackReceipt;
      const newReceipt: FeedbackReceipt = {
        receiptId: data.receiptId,
        category: payload?.category || category,
        pagePath: payload?.pagePath || pagePath.trim(),
        summary: payload?.summary || redactPii(summary.trim()).sanitized,
        details: payload?.details || redactPii(details.trim()).sanitized,
        redactedFields: Array.isArray(data.redactedFields) ? data.redactedFields : [],
        persisted: Boolean(data.persisted),
        submittedAt: payload?.submittedAt || new Date().toISOString(),
      };

      const updated = [newReceipt, ...receipts].slice(0, 10);
      setReceipts(updated);
      saveFeedbackReceipts(updated);
      setSummary("");
      setDetails("");

      toast.success(
        newReceipt.redactedFields.length > 0
          ? `Feedback submitted (${newReceipt.receiptId}). Automatically redacted: ${newReceipt.redactedFields.join(", ")}.`
          : `Feedback submitted (${newReceipt.receiptId}).`
      );
    } catch {
      toast.error("Network error while sending redacted diagnostics.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Privacy-Preserving Feedback &amp; Bug Report
            </CardTitle>
            <CardDescription className="mt-1">
              Report bugs or ATS/export feedback without exposing personal contact details,
              credentials, or resume text.
            </CardDescription>
          </div>
          <Badge variant="outline">PII Auto-Redacted</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="feedback-category">Category</Label>
              <select
                id="feedback-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                className="flex h-9 w-full rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-1 text-sm text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                {(Object.keys(CATEGORY_LABELS) as FeedbackCategory[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORY_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="feedback-route">Affected Page / Route</Label>
              <Input
                id="feedback-route"
                value={pagePath}
                onChange={(e) => setPagePath(e.target.value)}
                placeholder="/ats-checker"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="feedback-summary">Short Summary</Label>
            <Input
              id="feedback-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g., PDF export wraps section dates tightly on US Letter"
              maxLength={200}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="feedback-details">Steps or Details (do not paste full resumes)</Label>
            <Textarea
              id="feedback-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe expected vs actual behavior, template ID, or browser viewport..."
              rows={4}
              maxLength={2000}
            />
          </div>

          {liveRedaction.length > 0 && (
            <div
              role="status"
              className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
            >
              Detected sensitive patterns ({liveRedaction.join(", ")}). They will be replaced with
              redaction placeholders before saving or logging.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={submitting}>
              <Send className="mr-1.5 h-3.5 w-3.5" />
              {submitting ? "Submitting..." : "Submit Redacted Report"}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleCopyReport(buildClientRedactedText(), "draft")}
            >
              {copiedId === "draft" ? (
                <Check className="mr-1.5 h-3.5 w-3.5" />
              ) : (
                <Copy className="mr-1.5 h-3.5 w-3.5" />
              )}
              Copy Redacted Report
            </Button>
          </div>
        </form>

        {receipts.length > 0 && (
          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted-foreground)]">
              Recent Submitted Receipts (Redacted)
            </p>
            <div className="space-y-2">
              {receipts.map((item) => (
                <div
                  key={item.receiptId}
                  className="rounded-md border border-[var(--border)] bg-[var(--muted)]/40 p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold">{item.receiptId}</span>
                      <Badge variant="secondary">{CATEGORY_LABELS[item.category]}</Badge>
                      <span className="text-[var(--muted-foreground)]">{item.pagePath}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() =>
                        handleCopyReport(
                          `Receipt: ${item.receiptId}\nCategory: ${item.category}\nRoute: ${item.pagePath}\nSummary: ${item.summary}\nDetails: ${item.details}`,
                          item.receiptId
                        )
                      }
                    >
                      {copiedId === item.receiptId ? (
                        <Check className="mr-1 h-3 w-3" />
                      ) : (
                        <Copy className="mr-1 h-3 w-3" />
                      )}
                      Copy
                    </Button>
                  </div>
                  <p className="mt-1.5 font-medium text-[var(--foreground)]">{item.summary}</p>
                  <p className="mt-1 text-[var(--muted-foreground)]">{item.details}</p>
                  {item.redactedFields.length > 0 && (
                    <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                      Redacted fields: {item.redactedFields.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function FeedbackForm() {
  const hydrated = useIsHydrated();
  const { workspaceEpoch } = useWorkspace();

  if (!hydrated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Privacy-Preserving Feedback &amp; Bug Report</CardTitle>
          <CardDescription>Loading feedback form...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return <FeedbackFormContent key={workspaceEpoch} />;
}
