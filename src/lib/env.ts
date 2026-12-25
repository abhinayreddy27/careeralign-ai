import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().default("CareerAlign AI"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().default("gemini-3.5-flash-lite"),
  OPENAI_API_KEY: z.string().optional().default(""),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  AI_PROVIDER: z.enum(["gemini", "openai"]).default("gemini"),
  LATEX_COMPILER_URL: z.string().default("http://localhost:4001"),
  LATEX_COMPILER_API_KEY: z.string().optional().default(""),
  RAZORPAY_KEY_ID: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  NEXT_PUBLIC_RAZORPAY_ENABLED: z.string().optional().default("false"),
  NEXT_PUBLIC_BILLING_ENABLED: z.string().optional().default("false"),
  AI_DAILY_LIMIT_FREE: z.coerce.number().int().positive().default(15),
  AI_DAILY_LIMIT_PRO: z.coerce.number().int().positive().default(200),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().int().positive().default(10),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn("Environment validation warning:", parsed.error.flatten().fieldErrors);
    cachedEnv = serverEnvSchema.parse({});
    return cachedEnv;
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
  );
}

export function isGeminiConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.GEMINI_API_KEY && !env.GEMINI_API_KEY.includes("your-gemini-api-key")
  );
}

export function isLatexCompilerConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.LATEX_COMPILER_URL);
}

export function isRazorpayConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.NEXT_PUBLIC_RAZORPAY_ENABLED === "true" &&
      env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET
  );
}
