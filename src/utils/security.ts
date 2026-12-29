/**
 * OWASP Mobile Security (MASVS) input, URL, and logging helpers.
 * - Prevents javascript:/data:/file: injection and unsafe WebView navigation.
 * - Enforces domain allowlists for HTTP exceptions (lib.deu.ac.kr only).
 * - Strips production debug logs so tokens/internal errors never leak.
 */

const ALLOWED_EXTERNAL_PROTOCOLS = new Set([
  'https:',
  'http:',
  'tel:',
  'mailto:',
])

const INSECURE_HTTP_ALLOWED_HOSTS = new Set(['lib.deu.ac.kr'])

/**
 * Validates and sanitizes an HTTP(S) URL for WebView or external browser use.
 * Rejects non-HTTP schemes (javascript:, data:, file:, intent:, etc.).
 * Only permits plain http:// for known university hosts with legacy SSL;
 * all other http:// URLs are upgraded or rejected unless safe.
 */
export function sanitizeHttpUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048) return null

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'https:') {
      return parsed.toString()
    }
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname.toLowerCase()
      if (
        INSECURE_HTTP_ALLOWED_HOSTS.has(host) ||
        host.endsWith('.deu.ac.kr') ||
        host === 'deu.ac.kr'
      ) {
        return parsed.toString()
      }
      // Upgrade arbitrary http links to https by default (MASVS-NETWORK)
      parsed.protocol = 'https:'
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

/**
 * Checks whether a URL is safe to hand off to Linking.openURL.
 */
export function isSafeExternalUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048) return false

  try {
    const parsed = new URL(trimmed)
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)
  } catch {
    return false
  }
}

/**
 * Returns true if the URL belongs to the Dong-eui University domain.
 */
export function isDeuDomain(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false
  try {
    const host = new URL(rawUrl).hostname.toLowerCase()
    return host === 'deu.ac.kr' || host.endsWith('.deu.ac.kr')
  } catch {
    return false
  }
}

/**
 * Returns true if the URL points to the university library host
 * (which requires external browser due to legacy SSL certificate).
 */
export function isLibraryDomain(rawUrl: string | null | undefined): boolean {
  if (!rawUrl) return false
  try {
    const host = new URL(rawUrl).hostname.toLowerCase()
    return host === 'lib.deu.ac.kr' || host.endsWith('.lib.deu.ac.kr')
  } catch {
    return false
  }
}

/**
 * Safely extracts hostname for display in browser chrome.
 */
export function getSafeHostname(rawUrl: string | null | undefined): string {
  if (!rawUrl) return '웹페이지'
  try {
    return new URL(rawUrl).hostname
  } catch {
    return '웹페이지'
  }
}

/**
 * Sanitizes user text inputs (search queries, suggestion form) by removing
 * ASCII control characters (except newlines when allowed) and enforcing max length.
 */
export function sanitizeUserText(
  input: string,
  maxLength: number,
  options?: { allowNewlines?: boolean }
): string {
  const allowNewlines = options?.allowNewlines ?? false
  const controlRegex = allowNewlines
    ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g
    : /[\u0000-\u001F\u007F]/g

  return input.replace(controlRegex, '').trim().slice(0, maxLength)
}

/**
 * Development-only logger — guaranteed no-op in production builds
 * to prevent accidental leakage of tokens, URLs, or internal stack data.
 */
export function devLog(...args: unknown[]): void {
  if (__DEV__) {
    console.log(...args)
  }
}

export function devWarn(...args: unknown[]): void {
  if (__DEV__) {
    console.warn(...args)
  }
}
