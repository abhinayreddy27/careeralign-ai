import {
  getServerEnv,
  isGeminiConfigured,
  isLatexCompilerConfigured,
  isRazorpayConfigured,
  isSupabaseConfigured,
} from "./env";

function main() {
  const env = getServerEnv();
  console.log("CareerAlign AI Environment Check:");
  console.log("  App URL:", env.NEXT_PUBLIC_APP_URL);
  console.log("  Supabase configured:", isSupabaseConfigured());
  console.log("  Gemini API configured:", isGeminiConfigured());
  console.log("  LaTeX compiler URL:", isLatexCompilerConfigured() ? env.LATEX_COMPILER_URL : "not set");
  console.log("  Razorpay test mode:", isRazorpayConfigured());
}

main();
