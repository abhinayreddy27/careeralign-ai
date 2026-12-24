import { NextResponse } from "next/server";
import {
  getServerEnv,
  isGeminiConfigured,
  isLatexCompilerConfigured,
  isRazorpayConfigured,
  isSupabaseConfigured,
} from "@/lib/env";

export async function GET() {
  const env = getServerEnv();
  let latexCompilerReachable = false;

  if (isLatexCompilerConfigured()) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1500);
      const res = await fetch(`${env.LATEX_COMPILER_URL}/health`, {
        signal: controller.signal,
      });
      clearTimeout(timeout);
      latexCompilerReachable = res.ok;
    } catch {
      latexCompilerReachable = false;
    }
  }

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    services: {
      supabase: isSupabaseConfigured() ? "configured" : "not_configured",
      gemini: isGeminiConfigured() ? "configured" : "not_configured",
      latexCompiler: latexCompilerReachable ? "reachable" : "unreachable",
      razorpay: isRazorpayConfigured() ? "test_mode_enabled" : "disabled",
    },
  });
}
