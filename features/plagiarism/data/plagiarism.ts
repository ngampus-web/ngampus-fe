import type { PromoSlide } from "../../../components/shared/promo-slides"
export const turnitinDescription =
  "Dokumenmu diperiksa dengan alternatif Turnitin menggunakan sistem Ngampus Similarity Checker dengan praktis dan terjangkau"

export const plagiarismHub = {
  title: ["Cek tulisanmu", "sebelum dikumpulin"],
  description:
    "Cek similarity Turnitin, deteksi tulisan AI, atau parafrase manual. Bayar per file.",
}

export type PlagiarismService = {
  slug: string
  title: string
  description: string
  price: number
  summary: string
  filters: boolean
}

export const plagiarismServices: PlagiarismService[] = [
  {
    slug: "turnitin",
    title: "Cek Plagiasi Turnitin V2",
    description: turnitinDescription,
    price: 7000,
    summary:
      "Cek similarity satu dokumen. Laporan dan Digital Receipt tersedia di detail pesanan.",
    filters: true,
  },
  {
    slug: "cek-ai",
    title: "Cek AI",
    description:
      "Penasaran tulisanmu terdeteksi AI atau nggak? Cek dokumenmu dan lihat hasilnya di sini.",
    price: 6000,
    summary: "Cek deteksi AI satu dokumen. Hasil masuk ke WhatsApp.",
    filters: false,
  },
  {
    slug: "parafrase-manual",
    title: "Parafrase Manual",
    description:
      "Tulisan terasa terlalu mirip? Bantu rapikan dan parafrase tugasmu secara manual untuk kebutuhan AI maupun Turnitin",
    price: 25000,
    summary: "Parafrase manual satu dokumen. Hasil masuk ke WhatsApp.",
    filters: false,
  },
]

export const plagiarismFlowSteps = [
  {
    title: "Pilih Layanan",
    body: "Pilih layanan parafrase yang sesuai dengan kebutuhanmu",
  },
  {
    title: "Isi Data & Bayar",
    body: "Masukkan data dan dokumen yang diperlukan, lalu selesaikan pembayaran dengan metode yang tersedia",
  },
  {
    title: "Biar Kami yang Proses",
    body: "Dokumenmu akan kami proses sesuai layanan dan ketentuan yang kamu pilih",
  },
  {
    title: "Terima Laporan",
    body: "Setelah selesai, hasil parafrasemu akan dikirim dan bisa langsung kamu download untuk digunakan",
  },
]

export const plagiarismBenefits = [
  {
    title: "Cepat & Nggak Ribet",
    body: "Upload dokumenmu, pilih layanan yang kamu butuhkan, lalu tunggu hasilnya. Prosesnya dibuat simpel supaya kamu bisa langsung lanjut ngerjain tugas",
  },
  {
    title: "Akses 24 Jam",
    body: "Mau cek pagi, siang, atau bahkan pas deadline? Layanan Ngampus bisa kamu akses kapan pun kamu butuh",
  },
  {
    title: "Laporan Terverifikasi",
    body: "Dapatkan laporan hasil pengecekan yang jelas dan terverifikasi untuk membantu kamu memahami hasil similarity atau deteksi AI pada dokumenmu",
  },
]

export function getPlagiarismService(slug: string) {
  return plagiarismServices.find((service) => service.slug === slug)
}

export function formatStartPrice(price: number) {
  return `Start Rp ${price.toLocaleString("id-ID")}/file`
}

export const turnitinNoticeTitle = "Ketentuan Similarity Check"
export const aiCheckNoticeTitle = "Ketentuan Cek AI"

export const plagiarismCheckout = {
  summaryTitle: "Ringkasan Pembayaran",
  uploadTitle: "Upload Dokumen",
  uploadDescription: "PDF",
  emptyFile: "Belum ada dokumen",
  payLabel: "Bayar Sekarang",
}

export const plagiarismFilters = [
  {
    id: "sumber-kutipan",
    title: "Exclude Quotes",
    description: "Abaikan Kutipan",
    defaultChecked: true,
  },
  {
    id: "daftar-pustaka",
    title: "Exclude Bibliography",
    description: "Abaikan Daftar Pustaka",
    defaultChecked: false,
  },
  {
    id: "exclude-matches",
    title: "Exclude Small Matches",
    description: "Abaikan Kesamaan Kecil",
    defaultChecked: false,
  },
] as const

const rp = (value: number) => `Rp${value.toLocaleString("id-ID")}`

/** Shown when the banner API is unavailable or has no live banners. */
export function fallbackPlagiarismSlides(
  prices: Record<string, number>
): PromoSlide[] {
  return [
    {
      image: "/images/plagiarism/banner-paraphrase-481e56460a.png",
      href: "/cek-plagiarisme/parafrase-manual",
      label: "Parafrase",
      alt: `Jasa parafrase bergaransi dan cepat, mulai dari ${rp(prices["parafrase-manual"])} per file`,
    },
    {
      image: "/images/plagiarism/banner-turnitin-770cddf96c.png",
      href: "/cek-plagiarisme/turnitin",
      label: "Turnitin",
      alt: `Cek persentase plagiarisme murah, mulai dari ${rp(prices.turnitin)} per file`,
    },
    {
      image: "/images/plagiarism/banner-ai-fc01e12299.png",
      href: "/cek-plagiarisme/cek-ai",
      label: "Cek AI",
      alt: `Cek persentase AI 24 jam non-stop, mulai dari ${rp(prices["cek-ai"])} per file`,
    },
  ]
}
