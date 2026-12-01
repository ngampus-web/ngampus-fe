import { plagiarismDescription } from "../../plagiarism/data/plagiarism"

export const plagiarismDefault = {
  title: "Cek tulisanmu sebelum dikumpulin",
  description:
    "Cek similarity dokumen, deteksi tulisan AI, atau parafrase manual. Bayar per file.",
  services: [
    {
      slug: "plagiarisme",
      title: "Cek Plagiasi",
      description: plagiarismDescription,
      cta: "Klik di sini",
    },
    {
      slug: "cek-ai",
      title: "Cek AI",
      description:
        "Penasaran tulisanmu terdeteksi AI atau nggak? Cek dokumenmu dan lihat hasilnya di sini.",
      cta: "Klik di sini",
    },
    {
      slug: "parafrase-manual",
      title: "Parafrase Manual",
      description:
        "Tulisan terasa terlalu mirip? Bantu rapikan dan parafrase tugasmu secara manual untuk kebutuhan AI maupun Plagiarisme",
      cta: "Klik di sini",
    },
  ],
  stepsTitle: "Mau Check Plagiarisme? Nih caranya",
  steps: [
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
  ],
  benefitsTitle: "Kenapa Sih Harus Cek Plagiarisme di Ngampus?",
  benefits: [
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
  ],
  seo: {
    title: "Cek Plagiarisme Murah, Cek AI & Jasa Parafrase Manual",
    description:
      "Cek plagiarisme murah no repository mulai Rp 7.000/file, deteksi AI mulai Rp 6.000/file, dan jasa parafrase manual 24 jam di Ngampus.co.id.",
    imageFileId: null as string | null,
  },
}
