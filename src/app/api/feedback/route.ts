import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";
import { getServerEnv, isSupabaseConfigured } from "@/lib/env";
import { redactPii } from "@/lib/security/pii-redaction";

const feedbackRequestSchema = z.object({
  category: z.enum(["bug", "ats_accuracy", "export_fidelity", "ui_ux", "feature_feedback"]),
  pagePath: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(5).max(200),
  details: z.string().trim().min(10).max(2000),
  browserInfo: z.string().trim().max(240).optional().default(""),
});

export async function POST(request: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`feedback:${auth.ctx.userId}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Feedback rate limit exceeded. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = feedbackRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please fill out category, route, summary (min 5 chars), and details (min 10 chars)." },
      { status: 400 }
    );
  }

  const summaryClean = redactPii(parsed.data.summary);
  const detailsClean = redactPii(parsed.data.details);
  const pageClean = redactPii(parsed.data.pagePath);
  const browserClean = redactPii(parsed.data.browserInfo);

  const redactedFields = Array.from(
    new Set([
      ...summaryClean.redactedFields,
      ...detailsClean.redactedFields,
      ...pageClean.redactedFields,
      ...browserClean.redactedFields,
    ])
  );

  const receiptId = `fb-${crypto.randomUUID().slice(0, 8)}`;
  const submittedAt = new Date().toISOString();

  const redactedPayload = {
    receiptId,
    category: parsed.data.category,
    pagePath: pageClean.sanitized,
    summary: summaryClean.sanitized,
    details: detailsClean.sanitized,
    browserInfo: browserClean.sanitized,
    redactedFields,
    submittedAt,
  };

  let persisted = false;
  const env = getServerEnv();
  if (isSupabaseConfigured() && env.SUPABASE_SERVICE_ROLE_KEY) {
    try {
      const adminClient = createClient(
        env.NEXT_PUBLIC_SUPABASE_URL,
        env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { persistSession: false, autoRefreshToken: false } }
      );
      const { error } = await adminClient.from("audit_logs").insert({
        user_id: auth.ctx.isGuestDev ? null : auth.ctx.userId,
        action: "user_feedback",
        resource_type: parsed.data.category,
        metadata: redactedPayload,
      });
      persisted = !error;
    } catch {
      persisted = false;
    }
  }

  return NextResponse.json({
    ok: true,
    receiptId,
    persisted,
    redactedFields,
    redactedPayload,
  });
}
