import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { validateLatexProject } from "@/lib/latex/security";
import { getAuthContext } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/ai/gemini";

const compileSchema = z.object({
  entryFile: z.string().default("main.tex"),
  files: z.array(
    z.object({
      path: z.string(),
      content: z.string(),
    })
  ),
});

const MAX_CACHE_ENTRIES = 100;
const CACHE_TTL_MS = 10 * 60_000;
const compileCache = new Map<string, { pdfBase64: string; log: string; cachedAt: number }>();

function setBoundedCache(key: string, val: { pdfBase64: string; log: string; cachedAt: number }) {
  if (compileCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = compileCache.keys().next().value;
    if (oldestKey) compileCache.delete(oldestKey);
  }
  compileCache.set(key, val);
}

export async function POST(req: Request) {
  const auth = await getAuthContext();
  if (!auth.ok) return auth.response;

  if (!checkRateLimit(`latex:${auth.ctx.userId}`, 15, 60_000)) {
    return NextResponse.json({ error: "LaTeX compiler rate limit exceeded." }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = compileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid compilation request", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const security = validateLatexProject(parsed.data.files);
    if (!security.valid) {
      return NextResponse.json(
        {
          success: false,
          error: "Security validation failed",
          log: security.errors.join("\n"),
        },
        { status: 400 }
      );
    }

    const userScope = auth.ctx.userId;

    const cacheKey = createHash("sha256")
      .update(`${userScope}:${JSON.stringify(parsed.data)}`)
      .digest("hex");

    const cached = compileCache.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
      return NextResponse.json({
        success: true,
        cached: true,
        jobId: cacheKey.slice(0, 12),
        log: `${cached.log}\n[Cache hit] Returned cached PDF.`,
        pdfBase64: cached.pdfBase64,
      });
    }

    const env = getServerEnv();

    const invokeCompiler = async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 55000); // 55s to allow Render Free cold start
      try {
        return await fetch(`${env.LATEX_COMPILER_URL}/compile`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(env.LATEX_COMPILER_API_KEY
              ? { "x-compiler-key": env.LATEX_COMPILER_API_KEY }
              : {}),
          },
          body: JSON.stringify(parsed.data),
          signal: controller.signal,
        });
      } finally {
        clearTimeout(timeout);
      }
    };

    try {
      // Lightweight wake-up ping for Render free-tier cold start
      await fetch(`${env.LATEX_COMPILER_URL}/health`, {
        signal: AbortSignal.timeout(15000),
      }).catch(() => {});

      let response = await invokeCompiler();
      if (response.status === 502 || response.status === 503) {
        await new Promise((r) => setTimeout(r, 2500));
        response = await invokeCompiler();
      }

      const json = await response.json();
      if (response.ok && json.pdfBase64) {
        setBoundedCache(cacheKey, {
          pdfBase64: json.pdfBase64,
          log: json.log || "",
          cachedAt: Date.now(),
        });
      }
      return NextResponse.json(
        { ...json, jobId: cacheKey.slice(0, 12), cached: false },
        { status: response.status }
      );
    } catch {
      return NextResponse.json(
        {
          success: false,
          compilerUnavailable: true,
          jobId: cacheKey.slice(0, 12),
          log: `Isolated LaTeX compiler service is not reachable at ${env.LATEX_COMPILER_URL}.\nIf hosted on Render Free, it may be waking from sleep (cold start takes ~30-50s)—please retry in a moment.\nLocally, start it with: docker compose up -d latex-compiler.`,
        },
        { status: 503 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Failed to process LaTeX compilation request." },
      { status: 500 }
    );
  }
}
