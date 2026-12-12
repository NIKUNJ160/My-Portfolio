/**
 * HTML escaping, URL sanitization, and safe attribute serialization helpers.
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;'
};

/**
 * Escapes untrusted text for safe insertion into HTML text nodes and attributes.
 */
export function escapeHtml(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch] || ch);
}

/**
 * Validates URLs for href/src attributes, blocking javascript:/vbscript:/data: URIs.
 */
export function safeUrl(url: unknown, fallback: string = '#'): string {
  if (typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) {
    return escapeHtml(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return escapeHtml(trimmed);
    }
  } catch {
    // Allow simple relative asset paths without leading slash if safe
    if (/^[a-zA-Z0-9._/-]+$/.test(trimmed)) {
      return escapeHtml(trimmed);
    }
  }
  return fallback;
}

/**
 * Sanitizes admin-authored rich HTML (blog body / SVG icon) by stripping active script vectors.
 */
export function sanitizeRichHtml(html: unknown, fallback: string = ''): string {
  if (typeof html !== 'string' || !html.trim()) return fallback;
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<(iframe|object|embed|base|meta|link)\b[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|xlink:href)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1=$2#$2');
}

/**
 * Serializes a value as HTML-attribute-safe JSON (for single- or double-quoted attributes).
 */
export function safeJsonAttr(value: unknown): string {
  return escapeHtml(JSON.stringify(value));
}
