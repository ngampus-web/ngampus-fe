import Image from "next/image"

const OPTIMIZABLE_HOSTS = new Set(["cdn.ngampus.co.id"])

function shouldSkipOptimizer(src: string) {
  if (!/^https?:\/\//.test(src)) return false
  try {
    const url = new URL(src)
    if (!OPTIMIZABLE_HOSTS.has(url.hostname)) return true
    // WebP assets on the CDN are already resized & compressed; serve directly from Cloudflare.
    return /\.webp$/i.test(url.pathname)
  } catch {
    return true
  }
}

/** Cover image from the CDN (optimized via Next.js for configured CDN hosts). */
export function BlogCover({
  src,
  alt,
  sizes,
  preload,
}: {
  src: string | null
  alt: string
  sizes: string
  preload?: boolean
}) {
  if (!src)
    return (
      <div className="aspect-video w-full rounded-2xl bg-surface" aria-hidden />
    )
  return (
    <Image
      src={src}
      alt={alt}
      width={1600}
      height={900}
      sizes={sizes}
      preload={preload}
      unoptimized={shouldSkipOptimizer(src)}
      className="aspect-video h-auto w-full rounded-2xl object-cover"
    />
  )
}
