import { BadgeCheck, Clock, Timer } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Breadcrumb } from "@/components/layout/breadcrumb"
import { Button } from "@/components/ui/button"
import type { PromoSlide } from "@/components/shared/promo-carousel"
import { PromoBanner } from "./promo-banner"
import {
  formatStartPrice,
  plagiarismServices,
} from "@/features/plagiarism/data/plagiarism"
import { serviceArtwork } from "@/features/plagiarism/data/service-artwork"
import { PAGE_DEFAULTS } from "@/features/content/defaults"
import {
  ALL_FEATURES_ON,
  PLAGIARISM_SLUG_FEATURE,
  type FeatureFlags,
} from "@/lib/features"
import type { PageContent } from "@/features/content/api"

export function PlagiarismServices({
  slides,
  startPrices,
  content = PAGE_DEFAULTS.plagiarism,
  features = ALL_FEATURES_ON,
}: {
  slides: PromoSlide[]
  /** Live "Start Rp …" per service slug (Pengaturan admin). */
  startPrices: Record<string, number>
  content?: PageContent<"plagiarism">
  /** Services switched off are left out of the list. */
  features?: FeatureFlags
}) {
  // Merge by position first: the content list follows the service list.
  const services = plagiarismServices
    .map((service, index) => ({
      ...service,
      ...content.services[index],
    }))
    .filter((service) => features[PLAGIARISM_SLUG_FEATURE[service.slug]])
  return (
    <>
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/" },
          { label: "Plagiarisme Checker" },
        ]}
      />
      <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 py-12 md:px-10 lg:py-16">
        <h1 className="sr-only">{content.title}</h1>
        {slides.length > 0 && <PromoBanner slides={slides} />}
        <div className="grid items-start gap-4 md:grid-cols-3">
          {services.map((service) => {
            const artwork = serviceArtwork[service.slug]
            return (
              <article
                key={service.slug}
                className="flex flex-col justify-between gap-6 rounded-2xl border border-line bg-white p-6"
              >
                <div className="flex flex-col gap-3">
                  {artwork && (
                    <Image
                      src={artwork}
                      alt=""
                      sizes="160px"
                      preload
                      className="mx-auto size-40 object-contain"
                    />
                  )}
                  <h2 className="text-[22px] leading-7 font-semibold tracking-[-0.02em]">
                    {service.title}
                  </h2>
                  <p className="text-sm leading-6 tracking-[-0.02em] text-subtle">
                    {service.description}
                  </p>
                </div>
                <div className="flex flex-col items-start gap-4">
                  <p className="text-base font-semibold tracking-[-0.02em]">
                    {formatStartPrice(
                      startPrices[service.slug] ?? service.price
                    )}
                  </p>
                  <Button asChild size="pill">
                    <Link href={`/cek-plagiarisme/${service.slug}`}>
                      {service.cta}
                    </Link>
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
      </section>
      <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 pb-16 md:px-10 lg:pb-20">
        <div className="flex flex-col gap-7 rounded-[28px] bg-surface-lilac px-4 py-10 text-plum-900 sm:gap-9 sm:px-8 sm:py-12">
          <h2 className="text-center text-[32px] leading-[1.2] font-medium tracking-[-0.02em]">
            {content.stepsTitle}
          </h2>
          <ol className="grid gap-4 md:grid-cols-2">
            {content.steps.map((step, index) => (
              <li
                key={step.title}
                className="flex items-center gap-4 rounded-2xl border border-plum-900/5 bg-white p-4 sm:gap-5 sm:p-5 lg:p-6"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-white sm:size-12">
                  {index + 1}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <h3 className="text-lg leading-snug font-semibold tracking-[-0.02em] lg:text-xl">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-subtle lg:text-base">
                    {step.body}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-8 px-5 pb-16 md:px-10 lg:pb-20">
        <h2 className="text-center text-[32px] leading-[1.2] font-medium tracking-[-0.02em]">
          {content.benefitsTitle}
        </h2>
        <ul className="grid gap-4 md:grid-cols-3">
          {content.benefits.map((item, index) => {
            const Icon = index === 0 ? Timer : index === 1 ? Clock : BadgeCheck
            return (
              <li
                key={item.title}
                className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-5"
              >
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-white">
                  <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                </span>
                <h3 className="text-base font-semibold tracking-[-0.02em]">
                  {item.title}
                </h3>
                <p className="text-sm leading-6 tracking-[-0.02em] text-subtle">
                  {item.body}
                </p>
              </li>
            )
          })}
        </ul>
      </section>
    </>
  )
}
