import type { StaticImageData } from "next/image"

import aiCheck from "@/public/images/home-services/ai-check.webp"
import paraphrase from "@/public/images/home-services/paraphrase.webp"
import plagiarism from "@/public/images/home-services/plagiarism.webp"

export const serviceArtwork: Partial<Record<string, StaticImageData>> = {
  plagiarisme: plagiarism,
  "cek-ai": aiCheck,
  "parafrase-manual": paraphrase,
}
