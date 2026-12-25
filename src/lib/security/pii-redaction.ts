export interface RedactionResult {
  sanitized: string;
  redactedFields: string[];
}

const REDACTION_PATTERNS: Array<{
  label: string;
  regex: RegExp;
  replacement: string;
}> = [
  {
    label: "email",
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: "[REDACTED_EMAIL]",
  },
  {
    label: "bearer_token",
    regex: /\bBearer\s+[A-Za-z0-9._~+/=-]{12,}/gi,
    replacement: "Bearer [REDACTED_TOKEN]",
  },
  {
    label: "api_key",
    regex: /\b(?:sk-[A-Za-z0-9_-]{16,}|AIza[0-9A-Za-z_-]{20,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|sb_(?:secret|publishable)_[A-Za-z0-9_-]{10,})\b/g,
    replacement: "[REDACTED_KEY]",
  },
  {
    label: "url_token",
    regex: /([?&](?:token|key|secret|auth|code|apikey|api_key|access_token|refresh_token)=)[^;&\s#"')<>]+/gi,
    replacement: "$1[REDACTED]",
  },
  {
    label: "phone",
    regex: /(?<!\w)(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){1,3}\d{3,5}(?!\w)/g,
    replacement: "[REDACTED_PHONE]",
  },
];

/**
 * Strips common personal identifiers and credentials from diagnostic feedback
 * before client display, local receipts, or server audit logging.
 */
export function redactPii(text: string): RedactionResult {
  let sanitized = text;
  const redactedSet = new Set<string>();

  for (const rule of REDACTION_PATTERNS) {
    const replaced = sanitized.replace(rule.regex, (fullMatch, group1) => {
      if (rule.label === "phone") {
        const digitCount = fullMatch.replace(/\D/g, "").length;
        if (digitCount < 10 || digitCount > 15) {
          return fullMatch;
        }
      }
      redactedSet.add(rule.label);
      if (rule.label === "url_token" && typeof group1 === "string") {
        return `${group1}[REDACTED]`;
      }
      return rule.replacement;
    });
    sanitized = replaced;
  }

  return {
    sanitized,
    redactedFields: Array.from(redactedSet),
  };
}
