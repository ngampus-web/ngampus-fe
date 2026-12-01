import { ArrowUpRight } from "lucide-react"
import Image, { type StaticImageData } from "next/image"
import Link from "next/link"

import { SectionHeading } from "@/components/shared/section-heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ComingSoonService } from "./coming-soon-service"
import type { PageContent } from "@/features/content/api"
import { homeDefault } from "@/features/content/defaults/home"
import { isPathEnabled, type FeatureFlags } from "@/lib/features"
import assignmentArt from "@/public/images/home-services/assignment.webp"
import fileToolsArt from "@/public/images/home-services/file-tools.webp"
import formattingArt from "@/public/images/home-services/formatting.webp"
import marketplaceArt from "@/public/images/home-services/marketplace.webp"
import plagiarismArt from "@/public/images/home-services/plagiarism.webp"

const consultationServices = [
  { title: "Joki Tugasmu!", artwork: assignmentArt },
  { title: "Formatting Services", artwork: formattingArt },
]
const plagiarismPath = "/cek-plagiarisme"
const fileToolsPath = "/file-tools"

type ServiceCard = {
  title: string
  artwork: StaticImageData
} & ({ href: string; comingSoon?: false } | { href?: never; comingSoon: true })

const cardClassName =
  "group relative flex h-full w-full flex-col items-center gap-3 rounded-2xl text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary sm:gap-5"

export function ToolCategories({
  content,
  features,
}: {
  content: PageContent<"home">["toolCategories"]
  features: FeatureFlags
}) {
  const title =
    content.title.length === 2 &&
    content.title[0] === "Kuliah lebih praktis" &&
    content.title[1] === "bareng Ngampus"
      ? homeDefault.toolCategories.title
      : content.title
  const categories = content.items
    .map(({ title, href }) => ({
      title,
      href,
      path: href.split(/[?#]/, 1)[0].replace(/\/+$/, ""),
    }))
    .filter(({ path }) => isPathEnabled(path, features))

  const plagiarism = categories.find(({ path }) => path === plagiarismPath)
  const marketplace = categories.find(({ path }) => path === "/marketplace")
  const items: ServiceCard[] = [
    ...(plagiarism ? [{ ...plagiarism, artwork: plagiarismArt }] : []),
    ...(marketplace ? [{ ...marketplace, artwork: marketplaceArt }] : []),
    ...consultationServices.map(({ title, artwork }) => ({
      title,
      artwork,
      comingSoon: true as const,
    })),
    ...categories
      .filter((category) => category !== plagiarism && category !== marketplace)
      .map(({ title, href, path }) => ({
        title:
          path === fileToolsPath && title === "File tools"
            ? "File Tools"
            : title,
        href,
        artwork: path === fileToolsPath ? fileToolsArt : formattingArt,
      })),
  ]

  return (
    <section
      id="tools"
      className="w-full scroll-mt-16 px-5 pt-8 pb-16 text-plum-900 sm:px-8 md:pt-12 md:pb-20 lg:min-h-[732px] lg:pt-16"
    >
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-10 md:gap-14">
        <div className="flex flex-col items-center gap-5">
          <SectionHeading
            title={title}
            as="h1"
            description={content.description}
            align="center"
            className="gap-4 [&_h1]:text-[clamp(2rem,4.5vw,3.5rem)] [&_h1]:leading-[1.08] [&_h1]:font-semibold [&_h1]:tracking-[-0.045em] [&_p]:max-w-[38rem] [&_p]:leading-relaxed [&_p]:text-plum-700"
          />
          {isPathEnabled(plagiarismPath, features) && (
            <Button asChild size="pill" className="h-11 px-5">
              <Link href={plagiarismPath}>Yuk Cek Sekarang</Link>
            </Button>
          )}
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 sm:gap-x-6 lg:grid-cols-[repeat(auto-fit,minmax(10.5rem,1fr))]">
          {items.map(({ title, href, artwork, comingSoon }) => {
            const card = (
              <>
                <div className="relative aspect-[5/4] w-full lg:min-h-[184px]">
                  <div className="absolute inset-x-0 bottom-0 h-[62%] rounded-2xl bg-[#f5eaf0] transition-colors group-hover:bg-[#f1dfe9] sm:rounded-3xl" />
                  <div className="absolute inset-x-[11%] bottom-[12%] h-[16%] rounded-[50%] bg-[#dec2d1]" />
                  <Image
                    src={artwork}
                    alt=""
                    sizes="(max-width: 500px) 35vw, 160px"
                    className="absolute bottom-[12%] left-1/2 h-auto w-[min(70%,160px)] -translate-x-1/2 object-contain motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 lg:w-[min(100%,160px)]"
                  />
                </div>
                <span className="flex items-center justify-center gap-1.5 text-[15px] leading-tight font-semibold tracking-[-0.03em] group-hover:text-plum-700 sm:text-xl lg:text-[22px]">
                  {title}
                  {!comingSoon && (
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-plum-700 sm:size-4"
                    />
                  )}
                </span>
                {comingSoon && (
                  <Badge
                    variant="outline"
                    className="absolute top-0 right-0 z-10 border-primary/25 bg-primary/10 text-plum-900"
                  >
                    Coming Soon
                  </Badge>
                )}
              </>
            )
            const opensChat = href?.startsWith("https://wa.me/")
            return (
              <li key={href ?? title}>
                {comingSoon ? (
                  <ComingSoonService title={title} className={cardClassName}>
                    {card}
                  </ComingSoonService>
                ) : (
                  <Link
                    href={href}
                    target={opensChat ? "_blank" : undefined}
                    rel={opensChat ? "noopener noreferrer" : undefined}
                    className={cardClassName}
                  >
                    {card}
                  </Link>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
