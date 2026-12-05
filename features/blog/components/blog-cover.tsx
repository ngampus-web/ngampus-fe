import Image from "next/image"

import { shouldSkipImageOptimizer } from "@/lib/image"

/** Cover image from the CDN (optimized via Next.js when not already WebP). */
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
      unoptimized={shouldSkipImageOptimizer(src)}
      className="aspect-video h-auto w-full rounded-2xl object-cover"
    />
  )
}
