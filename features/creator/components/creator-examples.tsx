import {
  Clapperboard,
  ExternalLink,
  MessageSquareText,
  Play,
} from "lucide-react"

import type { CreatorExample } from "@/lib/api/endpoints/content"

const PLATFORM: Record<CreatorExample["platform"], string> = {
  tiktok: "TikTok",
  instagram: "Instagram",
  x_threads: "X / Threads",
}

function ExampleCards({
  title,
  items,
  video = false,
}: {
  title: string
  items: CreatorExample[]
  video?: boolean
}) {
  const Icon = video ? Clapperboard : MessageSquareText
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <Icon className="size-5 shrink-0 text-primary" aria-hidden />
        <h3 className="text-base font-semibold tracking-[-0.02em] text-plum-900">
          {title}
        </h3>
      </div>
      <ul className="flex flex-col gap-3">
        {items.map((item) => {
          const platform = PLATFORM[item.platform]
          const caption = item.caption?.trim()
          const label =
            !caption || /^(?:contoh|contoh konten)$/i.test(caption)
              ? `Contoh ${video ? "video" : "post"} ${platform}`
              : caption
          return (
            <li key={item.id} className="min-w-0">
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex h-full min-w-0 items-start gap-4 rounded-2xl border border-transparent bg-white p-5 transition-colors hover:border-primary/35 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:p-6"
              >
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white"
                  aria-hidden
                >
                  {video ? (
                    <Play className="size-5 fill-current" />
                  ) : (
                    <MessageSquareText className="size-5" />
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col items-start gap-2">
                  <span className="text-xs font-medium text-subtle">
                    {platform}
                  </span>
                  <span className="text-base leading-6 font-semibold wrap-anywhere text-plum-900">
                    {label}
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                    {video ? "Tonton video" : "Lihat post"}
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  </span>
                  <span className="text-xs leading-5 text-subtle">
                    Dibuka di {platform}
                  </span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Examples managed in admin; hidden until at least one is published. */
export function CreatorExamples({
  video,
  post,
}: {
  video: CreatorExample[]
  post: CreatorExample[]
}) {
  if (!video.length && !post.length) return null
  return (
    <section
      id="creator-contoh"
      className="scroll-mt-24 rounded-[28px] bg-surface-lilac p-5 sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="mb-2 text-xs font-semibold tracking-widest text-primary uppercase">
          Cari inspirasi
        </p>
        <h2 className="text-2xl leading-tight font-semibold tracking-[-0.03em] text-plum-900 sm:text-[30px]">
          Contoh konten buat referensimu
        </h2>
        <p className="mt-3 text-sm leading-6 text-subtle">
          Lihat contoh video dan post, lalu buat versi original dengan gaya
          ceritamu sendiri.
        </p>
      </div>
      <div
        className={`mt-7 grid gap-6 ${video.length > 0 && post.length > 0 ? "md:grid-cols-2" : ""}`}
      >
        {video.length > 0 && (
          <ExampleCards title="Video TikTok & Instagram" items={video} video />
        )}
        {post.length > 0 && (
          <ExampleCards title="Post X / Threads" items={post} />
        )}
      </div>
    </section>
  )
}
