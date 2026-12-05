const OPTIMIZABLE_HOSTS = new Set(["cdn.ngampus.co.id"])

/**
 * Skips Next.js Image Optimization for remote hosts outside `remotePatterns`
 * and for already-compressed `.webp` assets served directly from the CDN.
 */
export function shouldSkipImageOptimizer(src: string) {
  if (!/^https?:\/\//.test(src)) return false
  try {
    const url = new URL(src)
    if (!OPTIMIZABLE_HOSTS.has(url.hostname)) return true
    return /\.webp$/i.test(url.pathname)
  } catch {
    return true
  }
}
