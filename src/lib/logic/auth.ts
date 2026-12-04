/**
 * Ensures post-auth redirect targets stay within the app (blocks protocol-relative or external URLs).
 */
export function sanitizeNextPath(next: string | null | undefined, fallback = '/today'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//')) return fallback;
  return next;
}
