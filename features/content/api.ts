import { upgradeCreatorGuide } from "./creator-content"
import type { Metadata } from "next"
import { serverGet } from "@/lib/api/server"
import { normalizeNgampusBrand } from "@/lib/normalize-ngampus-brand"
import {
  buildAlternates,
  buildOpenGraph,
  buildTwitterCard,
  CORE_SEO_KEYWORDS,
  MARKETPLACE_SEO_KEYWORDS,
  PLAGIARISM_SEO_KEYWORDS,
} from "@/lib/seo"
import { PAGE_DEFAULTS } from "./defaults"
import { readContentDraft } from "./preview"

export type ContentPage = Exclude<keyof typeof PAGE_DEFAULTS, "footer">
type WithImages<T> = T extends object
  ? { [K in keyof T]: WithImages<T[K]> } & { imageUrl?: string | null }
  : T
export type PageContent<K extends ContentPage> = WithImages<
  (typeof PAGE_DEFAULTS)[K]
> & { contentHtml?: string }

const PAGE_CANONICAL_PATH: Record<ContentPage, string> = {
  home: "/",
  plagiarism: "/cek-plagiarisme",
  marketplace: "/marketplace",
  creator: "/creator",
  terms: "/syarat-ketentuan",
  privacy: "/kebijakan-privasi",
}

const PAGE_SEO_KEYWORDS: Partial<Record<ContentPage, string[]>> = {
  home: CORE_SEO_KEYWORDS,
  plagiarism: PLAGIARISM_SEO_KEYWORDS,
  marketplace: MARKETPLACE_SEO_KEYWORDS,
}

const LEGACY_GENERIC_TITLES: Partial<Record<ContentPage, string[]>> = {
  plagiarism: ["Plagiarisme Checker"],
  marketplace: ["Marketplace"],
}

const LEGACY_GENERIC_DESCRIPTIONS: Partial<Record<ContentPage, string[]>> = {
  home: [
    "Platform kuliah all-in-one: cek plagiasi, deteksi AI, akses AI premium, dan file tools untuk mahasiswa Indonesia.",
  ],
  plagiarism: [
    "Cek similarity dokumen, deteksi tulisan AI, atau parafrase manual.",
  ],
  marketplace: [
    "Beli akses ChatGPT, Claude, Gemini, Canva, CapCut, dan Spotify.",
  ],
}

function upgradePlagiarismCopy(content: PageContent<"plagiarism">) {
  const defaults = PAGE_DEFAULTS.plagiarism.services[0]
  return {
    ...content,
    services: content.services.map((service) =>
      service.slug === "plagiarisme"
        ? {
            ...service,
            title:
              service.title === "Cek Plagiasi Plagiarisme V2"
                ? defaults.title
                : service.title,
            description: [
              "Cek kemiripan dokumenmu dengan Ngampus Similarity Checker untuk pengecekan plagiarisme. Praktis dan terjangkau!",
              "Cek kemiripan dokumenmu dengan Ngampus Similarity Checker untuk pengecekan plagiarisme. Praktis dan terjangkau! Cek dulu sebelum submit tugas ke kampus, biar lebih siap!",
              "Cek similarity tugasmu dengan Plagiarisme, biar kamu bisa tahu bagian mana yang perlu diperbaiki",
              "Dokumenmu diperiksa dengan alternatif Plagiarisme menggunakan sistem Ngampus Similarity Checker dengan praktis dan terjangkau",
            ].includes(service.description)
              ? defaults.description
              : service.description,
          }
        : service
    ),
  }
}

export async function getPageContent<K extends ContentPage>(
  page: K
): Promise<PageContent<K>> {
  const draft = await readContentDraft()
  if (draft?.page === page) {
    return normalizeNgampusBrand(draft.value as PageContent<K>)
  }
  try {
    const content = (await serverGet<PageContent<K>>(`/content/pages/${page}`))
      .data
    if (page === "plagiarism") {
      return upgradePlagiarismCopy(
        content as PageContent<"plagiarism">
      ) as unknown as PageContent<K>
    }
    return page === "creator"
      ? (upgradeCreatorGuide(
          content as PageContent<"creator">
        ) as unknown as PageContent<K>)
      : content
  } catch {
    return PAGE_DEFAULTS[page] as PageContent<K>
  }
}

export async function pageMetadata(page: ContentPage): Promise<Metadata> {
  const { seo } = await getPageContent(page)
  const fallbackSeo = PAGE_DEFAULTS[page].seo
  const title =
    !seo.title || LEGACY_GENERIC_TITLES[page]?.includes(seo.title.trim())
      ? fallbackSeo.title
      : seo.title
  const description =
    !seo.description ||
    LEGACY_GENERIC_DESCRIPTIONS[page]?.includes(seo.description.trim())
      ? fallbackSeo.description
      : seo.description
  const canonical = PAGE_CANONICAL_PATH[page]
  const keywords = PAGE_SEO_KEYWORDS[page]
  return {
    ...((await readContentDraft())
      ? { robots: { index: false, follow: false } }
      : {}),
    title,
    description,
    ...(keywords ? { keywords } : {}),
    alternates: buildAlternates(canonical),
    openGraph: buildOpenGraph({
      title,
      description,
      path: canonical,
      image: seo.imageUrl,
    }),
    twitter: buildTwitterCard({
      title,
      description,
      image: seo.imageUrl,
    }),
  }
}
