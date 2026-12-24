# AI Prompts & Guardrails — CareerAlign AI

All AI calls execute exclusively on the server (`src/lib/ai/gemini.ts`) using `@google/genai` with `STRICT_TRUTHFULNESS_SYSTEM_PROMPT`:

1. **No Fabrication**: Never invent employers, job titles, dates, degrees, certifications, skills, or numerical metrics.
2. **User Approval**: All resume edits are returned as `{ originalText, suggestedText, reason }` for explicit user accept/reject.
3. **Prompt-Injection Defense**: Job descriptions and pasted text are sanitized (`sanitizeUntrustedText`) before prompt construction.
4. **Schema Validation**: Every Gemini response is parsed and validated with Zod before reaching the UI.
5. **Privacy Consent**: Users must acknowledge external AI processing before submitting resume text.
