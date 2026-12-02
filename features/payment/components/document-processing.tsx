import { Check, FileSearch, LoaderCircle } from "lucide-react"

export function DocumentProcessing({
  paraphrase = false,
}: {
  paraphrase?: boolean
}) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-primary/5 p-5 sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <span className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
          <FileSearch className="size-8" strokeWidth={1.5} aria-hidden />
          <span className="absolute -right-1 -bottom-1 flex size-6 items-center justify-center rounded-full bg-primary text-white">
            <LoaderCircle
              className="size-4 animate-spin motion-reduce:animate-none"
              aria-hidden
            />
          </span>
        </span>
        <div className="min-w-0" role="status">
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
            <Check className="size-3.5" aria-hidden /> Pembayaran diterima
          </p>
          <h3 className="text-xl leading-7 font-semibold tracking-tight text-plum-900">
            {paraphrase
              ? "Tim kami sedang merapikan dokumenmu"
              : "Sebentar ya, dokumenmu sedang dicek"}
          </h3>
          <p className="mt-2 text-sm leading-6 text-subtle">
            {paraphrase
              ? "Dokumenmu sedang ditinjau dan dikerjakan oleh tim. Hasilnya akan muncul di halaman ini setelah selesai."
              : "Pengecekan sedang berjalan. Setelah selesai, laporan akan tersedia di halaman ini untuk kamu unduh."}
          </p>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-4 border-t border-primary/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-xs leading-5 text-subtle">
          <span
            className="size-1.5 shrink-0 rounded-full bg-primary"
            aria-hidden
          />
          Status diperbarui otomatis
        </p>
      </div>
      <p className="mt-4 text-xs leading-5 text-subtle">
        Simpan nomor pesananmu jika ingin membuka halaman ini lagi nanti.
      </p>
    </div>
  )
}
