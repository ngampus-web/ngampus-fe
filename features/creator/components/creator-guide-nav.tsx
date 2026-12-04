"use client"

import {
  Clapperboard,
  ListChecks,
  PenLine,
  UsersRound,
  Wallet,
} from "lucide-react"
import { useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"

const guideLinks = [
  { label: "Cara ikut", href: "#creator-cara-ikut", icon: ListChecks },
  { label: "Reward", href: "#creator-reward", icon: Wallet },
  { label: "Syarat platform", href: "#creator-platform", icon: UsersRound },
  { label: "Contoh konten", href: "#creator-contoh", icon: Clapperboard },
  { label: "Panduan konten", href: "#creator-panduan", icon: PenLine },
]

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange)
  return () => window.removeEventListener("hashchange", onChange)
}

function activeHash() {
  const hash = window.location.hash
  return guideLinks.some((link) => link.href === hash)
    ? hash
    : guideLinks[0].href
}

const initialHash = () => guideLinks[0].href

export function CreatorGuideNav() {
  const selected = useSyncExternalStore(
    subscribeToHash,
    activeHash,
    initialHash
  )

  return (
    <nav
      aria-label="Panduan Ngampus Creator"
      className="flex h-[60px] min-w-0 [scrollbar-width:none] gap-1 overflow-x-auto rounded-full bg-surface-lilac p-1.5"
    >
      {guideLinks.map(({ label, href, icon: Icon }) => {
        const active = selected === href
        return (
          <a
            key={href}
            href={href}
            aria-current={active ? "location" : undefined}
            className={cn(
              "flex h-full shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary sm:text-sm lg:min-w-0 lg:flex-1",
              active
                ? "bg-white text-plum-900 shadow-sm"
                : "text-plum-700 hover:bg-white/60 hover:text-plum-900"
            )}
          >
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full",
                active ? "bg-primary text-white" : "text-primary"
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            {label}
          </a>
        )
      })}
    </nav>
  )
}
