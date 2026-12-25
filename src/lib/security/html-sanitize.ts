/**
 * Client- and server-safe HTML sanitizer that strips executable elements,
 * inline event handlers, and javascript:/data:text/html URLs.
 */
export function sanitizeRichTextHtml(html: string): string {
  if (!html) return "";
  return html
    .replace(/<(script|iframe|object|embed|svg|style|link|meta|base)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|svg|style|link|meta|base)[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html):[\s\S]*?\2/gi, '$1="#"')
    .trim();
}
