import {
  Clock3,
  ExternalLink,
  LoaderCircle,
  QrCode,
  RefreshCw,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { rupiah } from "../services/order-rules"

export function QrisPaymentCard({
  code,
  qr,
  amount,
  remaining,
  loading,
  error,
  paymentUrl,
  onRetry,
  children,
}: {
  code: string
  qr: string
  amount: number | null
  remaining: string
  loading: boolean
  error: string
  paymentUrl?: string | null
  onRetry: () => void
  children?: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-plum-900">
          <QrCode className="size-5 text-primary" aria-hidden /> Bayar dengan
          QRIS
        </div>
        {!loading && !error && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary">
            <Clock3 className="size-3.5" aria-hidden />{" "}
            <span className="tabular-nums">Sisa {remaining}</span>
            <span className="sr-only">waktu pembayaran tersisa</span>
          </span>
        )}
      </div>
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface/50 px-4 py-6 text-center sm:px-6">
        {loading ? (
          <div
            role="status"
            className="flex min-h-72 flex-col items-center justify-center gap-4"
          >
            <span className="flex size-16 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
              <LoaderCircle
                className="size-7 animate-spin motion-reduce:animate-none"
                aria-hidden
              />
            </span>
            <div>
              <p className="font-semibold text-plum-900">
                Sebentar, QRIS-mu sedang disiapkan
              </p>
              <p className="mt-2 text-sm text-subtle">
                Kode pembayaran akan muncul di sini.
              </p>
            </div>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex min-h-64 max-w-sm flex-col items-center justify-center gap-4"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl bg-white text-primary">
              <QrCode className="size-7" aria-hidden />
            </span>
            <div>
              <h3 className="font-semibold text-plum-900">
                QRIS belum bisa ditampilkan
              </h3>
              <p className="mt-2 text-sm leading-6 text-subtle">{error}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="pill"
              onClick={onRetry}
              className="gap-2 bg-white"
            >
              <RefreshCw className="size-4" aria-hidden /> Muat ulang QRIS
            </Button>
          </div>
        ) : (
          <>
            <div>
              <p className="text-xs text-subtle">Total pembayaran</p>
              <p className="mt-1 text-3xl font-semibold tracking-tight text-plum-900">
                {amount === null ? "—" : rupiah(amount)}
              </p>
            </div>
            {qr && (
              <div className="w-full max-w-60 rounded-2xl border border-line bg-white p-3 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- generated QR data URL */}
                <img
                  src={qr}
                  alt={`QRIS pembayaran ${code}`}
                  width={248}
                  height={248}
                  className="h-auto w-full"
                />
              </div>
            )}
            <p className="max-w-xs text-sm leading-6 text-subtle">
              {qr
                ? "Scan kode ini lewat aplikasi bank atau e-wallet pilihanmu."
                : "Lanjutkan pembayaran melalui halaman pembayaran."}
            </p>
            <div className="flex w-full flex-wrap justify-center gap-3">
              {paymentUrl && (
                <Button
                  asChild
                  variant={qr ? "ghost" : "default"}
                  size="pill"
                  className="gap-2"
                >
                  <a href={paymentUrl} target="_blank" rel="noreferrer">
                    Buka pembayaran{" "}
                    <ExternalLink className="size-4" aria-hidden />
                  </a>
                </Button>
              )}
            </div>
          </>
        )}
      </div>
      {!loading && !error && (
        <>
          <div className="rounded-xl border border-primary/15 bg-primary/5 p-4">
            <p
              role="status"
              className="flex items-center gap-2 text-sm font-semibold text-plum-900"
            >
              <LoaderCircle
                className="size-4 shrink-0 animate-spin text-primary motion-reduce:animate-none"
                aria-hidden
              />{" "}
              Menunggu pembayaranmu
            </p>
            <p className="mt-2 text-xs leading-5 text-subtle">
              Sudah bayar? Konfirmasi berjalan otomatis. Cukup tunggu di sini,
              tidak perlu membayar ulang.
            </p>
          </div>
        </>
      )}
      {children}
    </div>
  )
}
