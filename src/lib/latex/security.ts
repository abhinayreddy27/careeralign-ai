export const FORBIDDEN_LATEX_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  { pattern: /\\write18/i, reason: "\\write18 shell execution is forbidden." },
  { pattern: /\\immediate\s*\\write/i, reason: "\\immediate\\write is forbidden." },
  { pattern: /\\openout/i, reason: "\\openout arbitrary file write is forbidden." },
  { pattern: /\\openin/i, reason: "\\openin arbitrary file read is forbidden." },
  { pattern: /\\input\s*\{\s*\//i, reason: "Absolute path \\input is forbidden." },
  { pattern: /\\include\s*\{\s*\//i, reason: "Absolute path \\include is forbidden." },
];

export function validateLatexProject(
  files: Array<{ path: string; content: string }>
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (files.length === 0) {
    errors.push("Project must contain at least one .tex file.");
  }
  if (files.length > 25) {
    errors.push("Project exceeds maximum of 25 files.");
  }

  let totalBytes = 0;
  for (const f of files) {
    if (!f.path || f.path.includes("..") || f.path.startsWith("/")) {
      errors.push(`Unsafe file path: ${f.path}`);
    }
    if (!/\.(tex|bib|cls|sty|txt)$/i.test(f.path)) {
      errors.push(`Unsupported file extension: ${f.path}`);
    }
    totalBytes += Buffer.byteLength(f.content, "utf-8");
    for (const rule of FORBIDDEN_LATEX_PATTERNS) {
      if (rule.pattern.test(f.content)) {
        errors.push(`${f.path}: ${rule.reason}`);
      }
    }
  }

  if (totalBytes > 1024 * 1024) {
    errors.push("Total LaTeX project size exceeds 1 MB limit.");
  }

  return { valid: errors.length === 0, errors };
}
