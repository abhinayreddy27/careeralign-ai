import { NextResponse } from "next/server";
import dns from "node:dns/promises";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";
import { sanitizeUntrustedText, parseJobDescription } from "@/lib/ats/jd-parser";
import { isPrivateOrReservedIp, validatePublicHttpUrl } from "@/lib/security/sanitize";

const MAX_RESPONSE_BYTES = 512 * 1024; // 512 KB cap
const FETCH_TIMEOUT_MS = 8000;

const requestSchema = z.object({
  url: z.string().min(8).max(2000),
});

async function resolveAndVerifyPublicHost(hostname: string): Promise<boolean> {
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) return false;
    return records.every((rec) => !isPrivateOrReservedIp(rec.address));
  } catch {
    return false;
  }
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr|br|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`jd-fetch:${auth.ctx.userId}`, 15, 60_000)) {
    return NextResponse.json({ error: "URL import rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsedBody = requestSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json({ error: "Invalid URL request." }, { status: 400 });
    }

    const urlCheck = validatePublicHttpUrl(parsedBody.data.url);
    if (!urlCheck.ok) {
      return NextResponse.json({ error: urlCheck.error }, { status: 400 });
    }

    const safeDns = await resolveAndVerifyPublicHost(urlCheck.url.hostname);
    if (!safeDns) {
      return NextResponse.json(
        { error: "Hostname resolved to a private or unreachable IP address." },
        { status: 403 }
      );
    }

    const res = await fetch(urlCheck.url.toString(), {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: {
        "User-Agent": "CareerAlignAI-JD-Fetcher/1.0",
        Accept: "text/html,text/plain;q=0.9",
      },
    });

    if (res.status >= 300 && res.status < 400) {
      return NextResponse.json(
        { error: "Redirects are blocked during URL import; paste the final public job posting URL directly." },
        { status: 400 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch job URL (HTTP ${res.status}). Paste the job description text directly instead.` },
        { status: 422 }
      );
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
      return NextResponse.json(
        { error: "Unsupported content type. Only public HTML or plain-text job pages are supported." },
        { status: 400 }
      );
    }

    const rawText = (await res.text()).slice(0, MAX_RESPONSE_BYTES);
    const plain = contentType.includes("text/html") ? htmlToPlainText(rawText) : rawText;
    const { cleanText, injectionDetected } = sanitizeUntrustedText(plain.slice(0, 20000));
    const parsedJd = parseJobDescription(cleanText);

    return NextResponse.json({
      sourceUrl: urlCheck.url.toString(),
      rawText: cleanText,
      promptInjectionDetected: injectionDetected,
      parsedJd,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to fetch the job posting URL (timeout or network block). Paste the job description text directly." },
      { status: 422 }
    );
  }
}
