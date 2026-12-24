import { z } from "zod";
import { callAiJson, STRICT_TRUTHFULNESS_SYSTEM_PROMPT } from "./provider";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

export { STRICT_TRUTHFULNESS_SYSTEM_PROMPT };

export const OptimizationSuggestionSchema = z.object({
  id: z.string(),
  targetSection: z.string(),
  originalText: z.string(),
  suggestedText: z.string(),
  reason: z.string(),
});

export const OptimizationResponseSchema = z.object({
  suggestions: z.array(OptimizationSuggestionSchema),
  keywordSuggestions: z.array(z.string()).default([]),
  generalNotes: z.string().default(""),
});

export async function callGeminiJson<T>(
  prompt: string,
  schema: z.ZodType<T>,
  timeoutMs = 25000
) {
  return callAiJson(prompt, schema, { timeoutMs });
}
