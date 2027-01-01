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

const ALLOWED_NON_HTTP_SCHEMES = new Set(['tel:', 'mailto:'])

const INSECURE_HTTP_ALLOWED_HOSTS = new Set(['lib.deu.ac.kr'])

const ALLOWED_STORE_HOSTS = new Set([
  'apps.apple.com',
  'itunes.apple.com',
  'play.google.com',
])

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!ipv4) return false
  const a = Number(ipv4[1])
  const b = Number(ipv4[2])
  if (a === 10 || a === 127 || a === 0) return true
  if (a === 169 && b === 254) return true
  if (a === 192 && b === 168) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  return false
}

/**
 * Validates and sanitizes an HTTP(S) URL for WebView or external browser use.
 * Rejects non-HTTP schemes (javascript:, data:, file:, intent:, etc.),
 * embedded credentials (user:pass@host), and private/loopback SSRF targets.
 * Only permits plain http:// for lib.deu.ac.kr (matching iOS ATS exception);
 * all other http:// URLs are upgraded to https:// by default (MASVS-NETWORK).
 */
export function sanitizeHttpUrl(
  rawUrl: string | null | undefined
): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048) return null

  try {
    const parsed = new URL(trimmed)
    // Reject embedded credentials (phishing / spoofed authority vector)
    if (parsed.username || parsed.password) return null
    // Reject loopback / RFC1918 / link-local SSRF targets
    if (isPrivateOrLoopbackHost(parsed.hostname)) return null

    if (parsed.protocol === 'https:') {
      return parsed.toString()
    }
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname.toLowerCase()
      if (
        INSECURE_HTTP_ALLOWED_HOSTS.has(host) ||
        host.endsWith('.lib.deu.ac.kr')
      ) {
        return parsed.toString()
      }
      // Upgrade all other http links to https by default (matches iOS ATS)
      parsed.protocol = 'https:'
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

/**
 * Validates remote store URLs (e.g. from Firestore app_config/version)
 * against official App Store / Play Store hosts only.
 */
export function sanitizeStoreUrl(
  rawUrl: string | null | undefined
): string | null {
  const safe = sanitizeHttpUrl(rawUrl)
  if (!safe) return null
  try {
    const parsed = new URL(safe)
    if (parsed.protocol !== 'https:') return null
    return ALLOWED_STORE_HOSTS.has(parsed.hostname.toLowerCase()) ? safe : null
  } catch {
    return null
  }
}

/**
 * Checks whether a URL uses an allowed non-HTTP external scheme (tel:, mailto:).
 */
export function isAllowedExternalScheme(
  rawUrl: string | null | undefined
): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048) return false

  try {
    const parsed = new URL(trimmed)
    return ALLOWED_NON_HTTP_SCHEMES.has(parsed.protocol)
  } catch {
    return false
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
