import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import type { SiteSettings } from "@/lib/api/endpoints/content"

/** Text and link are managed in admin settings (`site.announcement`). */
export function AnnouncementBar({
  announcement,
}: {
  announcement: SiteSettings["announcement"]
}) {
  if (!announcement.active) return null
  const url = announcement.url
  return (
    <div className="flex justify-center px-5 py-3 sm:px-8">
      <div className="flex min-h-13 max-w-[52rem] items-center gap-3 rounded-[2rem] border border-line bg-white p-3 text-plum-900 sm:gap-4 sm:rounded-full sm:py-[7px]">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-left text-sm leading-snug tracking-[-0.02em]">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0 text-[#128c46]"
          >
            <path d="M20.7 11.8a8.7 8.7 0 0 1-12.9 7.6L3.3 21l1.4-4.4a8.7 8.7 0 1 1 16-4.8Z" />
            <path
              fill="currentColor"
              stroke="none"
              d="M8.5 7.1c.3-.4.9-.4 1.1 0l1 2.2c.1.3 0 .6-.2.8l-.7.8c.6 1.4 1.7 2.5 3.1 3.1l.9-.9c.2-.2.5-.3.8-.2l2.1 1c.4.2.5.5.4.9-.2 1-1 1.6-2 1.6-3.5-.1-7.7-4.2-7.7-7.4 0-.8.4-1.6 1.2-1.9Z"
            />
          </svg>
          <span>{announcement.text}</span>
        </p>
        {url && (
          <Button
            asChild
            size="icon"
            className="size-9 rounded-full text-white md:w-auto md:px-4"
          >
            <Link
              href={url}
              target="_blank"
              rel="noreferrer"
              aria-label="Gabung Saluran WhatsApp Ngampus"
            >
              <ArrowRight className="size-5 md:hidden" aria-hidden />
              <span className="hidden md:inline">Gabung Sekarang</span>
            </Link>
          </Button>
        )}
      </div>
    </div>
  )
}
