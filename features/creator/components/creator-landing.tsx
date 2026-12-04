import { Check, ChevronDown, Info, Wallet } from "lucide-react"

import { CreatorBannerSubmit } from "@/features/creator/components/creator-banner-submit"
import { CreatorExamples } from "@/features/creator/components/creator-examples"
import { CreatorGuideNav } from "@/features/creator/components/creator-guide-nav"
import { CreatorHeader } from "@/features/creator/components/creator-header"
import { PAGE_DEFAULTS } from "@/features/content/defaults"
import type { PageContent } from "@/features/content/api"
import type { CreatorExample } from "@/lib/api/endpoints/content"

function GuideItem({ text, lead = false }: { text: string; lead?: boolean }) {
  if (lead) {
    const end = text.indexOf(". ")
    if (end >= 0)
      return (
        <>
          <strong>{text.slice(0, end + 1)}</strong>
          {text.slice(end + 1)}
        </>
      )
  }
  return (
    <>
      {text
        .split(
          /(akun pribadi|Reels|30 detik|Ngampus\.co\.id|pemilik akun yang terdaftar|screenshot atau tampilan website|format thread)/g
        )
        .map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
    </>
  )
}

function PlatformIcon({ icon }: { icon: string }) {
  if (icon === "instagram") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden
      >
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    )
  }

  if (icon === "tiktok") {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="currentColor"
        aria-hidden
      >
        <path d="M14.2 3c.4 2.4 1.8 4.1 4.1 4.4v2.8a7 7 0 0 1-4.1-1.3v6.4a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v2.9a2.8 2.8 0 1 0 1.9 2.7V3z" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932 6.064-6.933Zm-1.29 19.49h2.039L6.487 3.24H4.3l13.31 17.403Z" />
    </svg>
  )
}

export function CreatorLanding({
  examples,
  content = PAGE_DEFAULTS.creator,
}: {
  examples: { video: CreatorExample[]; post: CreatorExample[] }
  content?: PageContent<"creator">
}) {
  const {
    contentRules: campaignContentRules,
    feeNote: campaignFeeNote,
    fees: campaignFees,
    platforms: campaignPlatforms,
    sections: campaignSections,
    joinSteps: creatorJoinSteps,
  } = content

  return (
    <div className="flex min-h-svh flex-col bg-white">
      <CreatorHeader />
      <article className="mx-auto flex w-full max-w-[1180px] flex-col gap-12 px-5 py-8 md:px-10 lg:gap-16 lg:py-12">
        <div className="flex min-w-0 flex-col gap-5">
          <h1 className="sr-only">{content.title}</h1>
          {content.banner?.imageUrl && (
            <CreatorBannerSubmit
              imageUrl={content.banner.imageUrl}
              destination={content.banner.destination}
            />
          )}
          <CreatorGuideNav />
        </div>

        <section id="creator-cara-ikut" className="scroll-mt-24">
          <GuideHeading
            eyebrow="Mulai dari sini"
            title={content.joinTitle}
            description="Kenali alurnya dulu, lalu mulai berkarya dengan caramu sendiri."
          />
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {creatorJoinSteps.map((step, index) => (
              <li
                key={step.title}
                className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="text-base leading-6 font-semibold tracking-[-0.02em] text-plum-900">
                  {step.title}
                </h3>
                <p className="text-sm leading-6 text-subtle">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="creator-reward" className="scroll-mt-24">
          <GuideHeading
            eyebrow="Fee & bonus"
            title="Kontenmu punya nilai"
            description="Lihat pencapaian dan reward untuk setiap platform. Reward mengikuti hasil verifikasi kontenmu."
          />
          <div className="mt-7 grid gap-4 md:grid-cols-3">
            {campaignFees.map((fee) => {
              const platform = campaignPlatforms.find(
                (item) => item.name === fee.name
              )
              return (
                <div
                  key={fee.name}
                  className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6"
                >
                  <div className="mb-6 flex items-center gap-3">
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white"
                      aria-hidden
                    >
                      {platform ? (
                        <PlatformIcon icon={platform.icon} />
                      ) : (
                        <Wallet className="size-5" />
                      )}
                    </span>
                    <h3 className="text-base font-semibold text-plum-900">
                      {fee.name}
                    </h3>
                  </div>
                  <div className="mb-2 flex justify-between gap-3 text-xs text-subtle">
                    <span>Pencapaian</span>
                    <span>Reward</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {fee.text.split("\n").map((tier) => {
                      const [goal, ...reward] = tier.split("→")
                      return (
                        <li
                          key={tier}
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-4 text-sm leading-6"
                        >
                          {reward.length ? (
                            <>
                              <span className="text-subtle">
                                {goal.trim().replace(/^Mencapai\s+/i, "")}
                              </span>
                              <span className="font-semibold text-plum-900">
                                {reward.join("→").trim()}
                              </span>
                            </>
                          ) : (
                            <span>{tier}</span>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-subtle">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            {campaignFeeNote}
          </p>
        </section>

        <section
          id="creator-platform"
          className="scroll-mt-24 rounded-[28px] bg-surface-lilac p-5 sm:p-8"
        >
          <GuideHeading
            eyebrow="Syarat media sosial"
            title="Pilih platform yang paling kamu banget"
            description="Sebelum membuat konten, pastikan akun dan formatnya sudah sesuai panduan berikut."
          />
          <div className="mt-7 grid gap-4 lg:grid-cols-3">
            {campaignPlatforms.map((platform) => (
              <div
                key={platform.name}
                className="flex min-w-0 flex-col gap-5 rounded-2xl bg-white p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                    <PlatformIcon icon={platform.icon} />
                  </span>
                  <h3 className="font-semibold text-plum-900">
                    {platform.name}
                  </h3>
                </div>
                <ul className="space-y-4 text-sm leading-6 text-subtle [&_strong]:font-medium [&_strong]:text-plum-900">
                  {platform.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="mt-1 size-4 shrink-0 text-primary"
                        aria-hidden
                      />
                      <span className="min-w-0">
                        <GuideItem text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <CreatorExamples video={examples.video} post={examples.post} />

        <section id="creator-panduan" className="scroll-mt-24">
          <GuideHeading
            eyebrow="Biar kontenmu siap"
            title="Berkarya dengan panduan yang jelas"
            description="Baca poin-poin ini sebelum mengirim konten untuk diverifikasi."
          />
          <ul className="mt-7 grid gap-3 md:grid-cols-2">
            {campaignContentRules.map((item, index) => (
              <li
                key={item}
                className="flex items-start gap-3 rounded-2xl border border-line p-5 text-sm leading-6 text-subtle [&_strong]:font-semibold [&_strong]:text-plum-900"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <GuideItem text={item} lead />
                </span>
              </li>
            ))}
          </ul>
          {campaignSections.length > 0 && (
            <div className="mt-6 divide-y divide-line rounded-2xl border border-line px-5 sm:px-6">
              {campaignSections.map((section) => (
                <details key={section.title} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-plum-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                    {section.title}
                    <ChevronDown
                      className="size-5 shrink-0 text-subtle transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <ul className="mt-5 list-disc space-y-3 pl-5 text-sm leading-6 text-subtle [&_strong]:font-medium [&_strong]:text-plum-900">
                    {section.items.map((item) => (
                      <li key={item}>
                        <GuideItem text={item} lead />
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col items-start gap-5 rounded-[28px] bg-plum-700 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-8">
          <div className="min-w-0">
            <h2 className="text-2xl leading-tight font-semibold tracking-tight">
              Siap bagikan ceritamu?
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-6 text-white/80">
              Cek kembali panduannya, lalu kirim kontenmu melalui Ngampus
              Creator.
            </p>
          </div>
          <CreatorBannerSubmit
            label={content.submitLabel}
            className="h-12 px-6"
          />
        </section>
      </article>
    </div>
  )
}

function GuideHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="max-w-2xl">
      <p className="mb-2 text-xs font-semibold tracking-widest text-primary uppercase">
        {eyebrow}
      </p>
      <h2 className="text-2xl leading-tight font-semibold tracking-[-0.03em] text-plum-900 sm:text-[30px]">
        {title}
      </h2>
      <p className="mt-3 text-sm leading-6 text-subtle">{description}</p>
    </div>
  )
}
