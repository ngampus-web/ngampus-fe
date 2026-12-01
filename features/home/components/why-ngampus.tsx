import {
  BadgeCheck,
  Clock,
  Layers,
  Lock,
  Timer,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { SectionHeading } from "@/components/shared/section-heading"
import { Card } from "@/components/ui/card"
import { whyNgampus } from "@/features/home/data/home"
import type { PageContent } from "@/features/content/api"

const benefitIcons: Record<string, LucideIcon> = {
  "Harga Bersahabat": Wallet,
  "Proses Cepat": Timer,
  "Terpercaya & Bergaransi": BadgeCheck,
  "Akses 24 Jam": Clock,
  "Privasi Terjaga": Lock,
  "Lengkap dalam satu tempat": Layers,
}

export function WhyNgampus({
  content = whyNgampus,
}: {
  content?: PageContent<"home">["whyNgampus"]
}) {
  return (
    <section className="mx-auto w-full max-w-[1320px] px-5">
      <div className="flex flex-col gap-7 rounded-[28px] bg-surface-lilac px-4 py-10 text-plum-900 sm:gap-9 sm:px-8 sm:py-12 lg:px-14 lg:py-14">
        <SectionHeading
          title={content.title}
          align="center"
          className="[&_h2]:text-[clamp(1.75rem,4vw,3rem)] [&_h2]:font-semibold [&_h2]:tracking-[-0.04em]"
        />
        <ul className="grid gap-4 md:grid-cols-2">
          {content.items.map((item, index) => {
            const Icon = Object.values(benefitIcons)[index] ?? Layers
            return (
              <li key={item.title}>
                <Card className="h-full flex-row items-center gap-4 rounded-2xl border border-plum-900/5 bg-white p-4 text-plum-900 ring-0 sm:gap-5 sm:p-5 lg:p-6">
                  <div
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary sm:size-12"
                    aria-hidden
                  >
                    <Icon className="size-6 text-white" strokeWidth={1.75} />
                  </div>
                  <div className="flex min-w-0 flex-col gap-1">
                    <h3 className="text-lg leading-snug font-semibold tracking-[-0.02em] lg:text-xl">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-plum-700 lg:text-base">
                      {item.description}
                    </p>
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
