"use client"
import { RequestNotice } from "@/components/shared/request-notice"
import { notify } from "@/lib/toast"
import { UserFacingError } from "@/lib/errors"

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  FileText,
  LoaderCircle,
  QrCode,
  ShoppingBag,
  XCircle,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Dialog } from "radix-ui"
import { Button } from "@/components/ui/button"
import { Turnstile } from "@/features/auth/components/turnstile"
import { useGuestTurnstile } from "@/features/auth/hooks/use-guest-turnstile"
import { LinkGuestOrders } from "@/features/orders/components/link-guest-orders"
import { OrderUnlock } from "./order-unlock"
import { RequestError } from "@/lib/errors"
import { usePaymentOrder } from "../hooks/use-payment-order"
import { QrisPanel } from "./qris-panel"
import { DocumentProcessing } from "./document-processing"
import {
  effectiveStatus,
  formatFileSize,
  orderBackHref,
  rupiah,
  statusLabels,
} from "../services/order-rules"
import { apiGateway } from "../services/api-gateway"
import { previewGateway, simulateStatus } from "../services/preview-gateway"
import { turnaroundOptions } from "@/features/paraphrase/options"
import { AI_CHECK_ACCEPT } from "@/features/plagiarism/services/document-file"
import { PriceBreakdown } from "@/features/paraphrase/components/price-breakdown"
import { calculateParaphrasePrice } from "@/features/paraphrase/services/pricing"
import type { PaymentStatus } from "../types"
import type { ResultFile } from "@/types/api"

const wib = (iso: string) =>
  new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso))

export function PaymentFlow({
  orderId,
  gateway = false,
}: {
  orderId: string
  gateway?: boolean
}) {
  const {
    order,
    error: loadError,
    setOrder,
    refresh,
  } = usePaymentOrder(orderId, { pollMs: gateway ? 5_000 : 15_000 })
  const router = useRouter()
  const captcha = useGuestTurnstile()
  const showInvoice =
    gateway &&
    (order?.mode === "live"
      ? order.paymentConfirmed
      : order?.status === "processing" || order?.status === "completed")
  // Keep the invoice visible until the buyer continues to the order page.
  const leaveQr =
    gateway &&
    order?.mode === "live" &&
    order.status !== "pending" &&
    !showInvoice
  useEffect(() => {
    if (leaveQr) router.replace(`/pembayaran/${orderId}`)
  }, [leaveQr, router, orderId])
  const [now, setNow] = useState(() => Date.now())
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState("")
  const [busy, setBusy] = useState(false)
  const [resent, setResent] = useState(false)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (order === undefined && loadError)
    return (
      <div
        role="alert"
        className="mx-auto max-w-3xl px-5 py-24 text-center text-subtle"
      >
        <RequestNotice
          message={loadError}
          onRetry={() => {
            void refresh(true)
          }}
        />
      </div>
    )
  if (order === undefined)
    return (
      <div
        role="status"
        className="mx-auto max-w-3xl px-5 py-24 text-center text-subtle"
      >
        Memuat pesanan…
      </div>
    )
  if (!order)
    return (
      <OrderUnlock
        code={orderId}
        onUnlocked={() => {
          void refresh()
        }}
      />
    )

  const live = order.mode === "live"
  const invoiceNumber = order.id
  const details = order.details
  const isMarket = details.kind === "marketplace"
  const status = effectiveStatus(order, now)
  const terminal = ["expired", "cancelled", "failed"].includes(status)
  const deliveredVia =
    (details.kind === "marketplace" &&
      details.delivery?.channels
        .map((c) => (c === "whatsapp" ? "WhatsApp" : "Email"))
        .join(" & ")) ||
    "WhatsApp/Email"
  // A failed live document check keeps its payment; the file can be replaced.
  const docFailed = live && details.kind === "document" && status === "failed"
  const statusLabel = docFailed
    ? "Dokumen Gagal Diproses"
    : statusLabels[status]
  const activeStep =
    status === "completed" ? 2 : status === "processing" || docFailed ? 1 : 0
  const seconds = Math.max(
    0,
    Math.ceil((Date.parse(order.expiresAt) - now) / 1000)
  )
  const remaining = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`
  const deliveryRetryAt =
    details.kind === "marketplace" && details.delivery?.retryAt
      ? Date.parse(details.delivery.retryAt)
      : 0
  const cooldownLeft = Math.max(
    0,
    Math.ceil((Math.max(deliveryRetryAt, cooldownUntil) - now) / 1000)
  )
  const created = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(order.createdAt))
  const canDownload =
    live &&
    (details.kind === "paraphrase" || details.kind === "document") &&
    !!details.hasResult
  const canResubmit =
    docFailed && details.kind === "document" && (details.retriesLeft ?? 0) > 0
  async function resendDelivery() {
    setBusy(true)
    setError("")
    setResent(false)
    try {
      const retryAt = await apiGateway.resendDelivery(orderId)
      setCooldownUntil(new Date(retryAt).getTime())
      setResent(true)
      notify.success(
        "Permintaan kirim ulang diterima. Notifikasi sedang dikirim."
      )
    } catch (e) {
      const retryAt =
        e instanceof RequestError && e.code === "RATE_LIMITED"
          ? e.details?.retryAt
          : undefined
      if (typeof retryAt === "string")
        setCooldownUntil(new Date(retryAt).getTime())
      setError(notify.error(e, "Gagal mengirim ulang."))
    } finally {
      setBusy(false)
    }
  }
  async function resubmit(file: File) {
    setBusy(true)
    setError("")
    try {
      setOrder(await apiGateway.resubmit(orderId, file, captcha.consume()))
      notify.success("Dokumen berhasil dikirim ulang untuk diproses.")
    } catch (e) {
      setError(notify.error(e, "Dokumen gagal diunggah."))
    } finally {
      setBusy(false)
    }
  }
  async function downloadResult(file: ResultFile = "document") {
    setBusy(true)
    setError("")
    try {
      // Presigned with an attachment name: the browser downloads it.
      window.location.assign(await apiGateway.resultUrl(orderId, file))
      notify.success("Unduhan dimulai.")
    } catch (e) {
      setError(notify.error(e, "Hasil belum dapat diunduh."))
    } finally {
      setBusy(false)
    }
  }
  async function openPayment() {
    if (live) {
      router.push(`/pembayaran/${orderId}/qris`)
      return
    }
    setBusy(true)
    setError("")
    try {
      const { checkoutUrl } = await previewGateway.startPayment(orderId)
      router.push(checkoutUrl)
    } catch (e) {
      setError(notify.error(e, "Pembayaran belum dapat dibuka."))
    } finally {
      setBusy(false)
    }
  }
  async function cancelLive() {
    setBusy(true)
    setError("")
    try {
      setOrder(await apiGateway.cancel(orderId))
      notify.success("Pesanan berhasil dibatalkan.")
    } catch (e) {
      setError(notify.error(e, "Pesanan tidak dapat dibatalkan."))
    } finally {
      setBusy(false)
    }
  }
  function transition(next: PaymentStatus) {
    if (live) {
      if (next === "cancelled") void cancelLive()
      return
    }
    setError("")
    try {
      simulateStatus(orderId, next)
      if (gateway && next !== "processing")
        router.replace(`/pembayaran/${orderId}`)
    } catch (e) {
      setError(notify.error(e, "Status tidak dapat diperbarui."))
    }
  }
  async function copyId() {
    setCopyError("")
    try {
      await navigator.clipboard.writeText(invoiceNumber)
      setCopied(true)
      notify.success("Nomor invoice disalin.")
    } catch {
      setCopied(false)
      setCopyError(
        notify.error(
          new UserFacingError(
            "Salin otomatis gagal. Kamu bisa memilih dan menyalin nomor invoice secara manual."
          )
        )
      )
    }
  }

  return (
    <section className="mx-auto w-full max-w-[1060px] px-5 py-10 md:px-10 lg:py-14">
      {showInvoice && (
        <Dialog.Root
          open
          onOpenChange={(open) => {
            if (!open) router.replace(`/pembayaran/${orderId}`)
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/55" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-[81] max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-line bg-white p-6 shadow-xl sm:p-8">
              <Dialog.Title className="flex items-start gap-2.5 text-xl font-semibold tracking-tight">
                <CheckCircle2
                  aria-hidden="true"
                  className="mt-0.5 size-6 shrink-0 text-emerald-700"
                />
                Pembayaran QRIS terkonfirmasi
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm leading-6 text-subtle">
                Simpan nomor invoice ini untuk membuka status pesananmu kapan
                saja.
              </Dialog.Description>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
                <div className="min-w-0">
                  <p className="text-xs text-subtle">Nomor invoice</p>
                  <p className="mt-1 font-mono text-sm font-semibold break-all select-all">
                    {invoiceNumber}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="pill"
                  onClick={copyId}
                >
                  {copied ? <Check /> : <Copy />}
                  {copied ? "Tersalin" : "Salin nomor"}
                </Button>
              </div>
              {copied && (
                <p role="status" className="sr-only">
                  Nomor invoice disalin.
                </p>
              )}
              {copyError && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {copyError}
                </p>
              )}
              <Dialog.Close asChild>
                <Button size="pill" className="mt-6 w-full">
                  Lihat status pesanan <ArrowRight />
                </Button>
              </Dialog.Close>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
      {loadError && (
        <RequestNotice
          message={loadError}
          onRetry={() => {
            void refresh(true)
          }}
          stale
        />
      )}
      {live && !gateway && (
        <LinkGuestOrders
          key={orderId}
          code={orderId}
          ownership={order.ownership}
          onLinked={refresh}
        />
      )}
      <Link
        href={gateway ? `/pembayaran/${orderId}` : orderBackHref(order)}
        className="mb-6 inline-flex items-center gap-2 text-sm text-subtle hover:text-primary"
      >
        <ArrowLeft className="size-4" />
        {gateway ? "Kembali ke konfirmasi" : "Kembali ke layanan"}
      </Link>
      <div className="mb-8">
        <p className="mb-2 text-xs font-semibold tracking-widest text-primary uppercase">
          {isMarket ? "Marketplace" : details.title}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-plum-900 md:text-4xl">
          {gateway && status === "pending"
            ? "Pembayaran QRIS"
            : status === "completed"
              ? "Pesanan selesai"
              : status === "processing"
                ? isMarket
                  ? "Pesanan sedang diproses"
                  : "Dokumenmu sedang diproses"
                : terminal
                  ? statusLabel
                  : "Konfirmasi pesanan"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-subtle">
          {status === "pending"
            ? gateway
              ? "Selesaikan pembayaran lewat aplikasi bank atau e-wallet pilihanmu."
              : "Periksa rincian pesananmu sebelum melanjutkan pembayaran."
            : status === "processing" && !isMarket
              ? "Pembayaran sudah diterima. Pantau perkembangan dokumen dan unduh hasilnya di sini."
              : "Pantau status dan rincian pesananmu di sini."}
        </p>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="overflow-hidden rounded-3xl border border-line bg-white shadow-sm">
          <header className="border-b border-line bg-surface p-5 md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="min-w-0 flex-1 text-lg font-semibold break-words">
                {isMarket ? details.title : details.fileName}
              </h2>
              <span
                className={`rounded-full px-3 py-1.5 text-xs font-semibold ${status === "completed" ? "bg-emerald-50 text-emerald-700" : terminal ? "bg-red-50 text-red-700" : "bg-orange-50 text-orange-700"}`}
              >
                {statusLabel}
              </span>
            </div>
            <div className="mt-3 flex items-start gap-2 text-xs text-subtle">
              <span className="min-w-0 break-all">{order.id}</span>
              <button
                type="button"
                aria-label="Salin ID pesanan"
                onClick={copyId}
                className="shrink-0 rounded p-1 hover:bg-white"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-subtle">
              {created} WIB{" "}
              {copied && (
                <span role="status" className="ml-2 text-emerald-700">
                  ID disalin
                </span>
              )}
            </p>
            {copyError && !showInvoice && (
              <p role="alert" className="mt-2 text-sm text-red-600">
                {copyError}
              </p>
            )}
          </header>
          {!(gateway && status === "pending") && (
            <div className="border-b border-line px-4 py-6 md:px-7">
              <ol aria-label="Tahapan pesanan" className="flex">
                {["Menunggu Pembayaran", "Proses", "Selesai"].map(
                  (label, i) => (
                    <li
                      key={label}
                      aria-current={i === activeStep ? "step" : undefined}
                      className="relative flex flex-1 flex-col items-center gap-3 text-center"
                    >
                      {i < 2 && (
                        <div
                          className={`absolute top-4 left-1/2 h-0.5 w-full ${i < activeStep ? "bg-primary" : "bg-line"}`}
                        />
                      )}
                      <span
                        className={`relative flex size-9 items-center justify-center rounded-full border-2 text-sm font-semibold ${i <= activeStep && !terminal ? "border-primary bg-primary text-white" : "border-line bg-white text-subtle"}`}
                      >
                        {i < activeStep || status === "completed" ? (
                          <Check className="size-4" />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span
                        className={`max-w-24 text-xs leading-5 ${i === activeStep ? "font-semibold text-black" : "text-subtle"}`}
                      >
                        {label}
                      </span>
                    </li>
                  )
                )}
              </ol>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-6 p-5 md:p-7">
            {status === "pending" && gateway && live && (
              <QrisPanel
                code={orderId}
                remaining={remaining}
                onChanged={refresh}
              />
            )}
            {status === "pending" && gateway && !live && (
              <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-line bg-surface p-6 text-center">
                <div className="rounded-2xl border border-line bg-white p-7">
                  <QrCode className="size-24 text-subtle/40" strokeWidth={1} />
                </div>
                <p className="font-semibold">Area QRIS dari payment gateway</p>
                <p className="max-w-sm text-sm leading-6 text-subtle">
                  QR pembayaran asli akan tersedia setelah gateway terhubung.
                  Ikon ini tidak dapat digunakan untuk membayar.
                </p>
                <span className="text-sm text-subtle">
                  Waktu tersisa{" "}
                  <strong className="text-black tabular-nums">
                    {remaining}
                  </strong>
                </span>
              </div>
            )}
            {status === "processing" && !isMarket && (
              <DocumentProcessing
                paraphrase={details.slug === "parafrase-manual"}
              />
            )}
            <details
              open={
                !(gateway && status === "pending") && status !== "processing"
              }
              className="group"
            >
              <summary className="mb-5 cursor-pointer text-sm font-semibold text-plum-900">
                Detail pesanan
              </summary>
              <dl className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
                {(isMarket
                  ? [
                      details.customerEmail
                        ? ["Email pembeli", details.customerEmail]
                        : ["Nama pembeli", details.customerName],
                      ["Paket", details.plan],
                      ["Durasi", details.duration],
                      [
                        "Garansi",
                        details.warranty ?? "Sesuai ketentuan produk",
                      ],
                      ...(details.accountType
                        ? [["Tipe akun", details.accountType]]
                        : []),
                    ]
                  : [
                      ["Nama file", details.fileName],
                      ["Ukuran file", formatFileSize(details.fileSize)],
                      ["Layanan", details.title],
                      ...(details.kind === "paraphrase"
                        ? [
                            ["Nama", details.customerName],
                            [
                              "Jumlah kata",
                              `${details.wordCount.toLocaleString("id-ID")} kata`,
                            ],
                            [
                              "Bahasa",
                              details.language === "id"
                                ? "Indonesia"
                                : "Inggris",
                            ],
                            ["Bidang", details.field || "Tidak ada"],
                            ["Catatan", details.notes || "Tidak ada"],
                            [
                              "Estimasi pengerjaan",
                              turnaroundOptions
                                .filter((t) => t.id === details.turnaround)
                                .map((t) => `${t.label} · ${t.duration}`)
                                .join(""),
                            ],
                            ...details.reports.flatMap((r) => [
                              [
                                `Laporan ${r.type === "ai" ? "AI" : "Plagiarisme"}`,
                                `${r.file.name} · ${formatFileSize(r.file.size)}`,
                              ],
                              [
                                `Skor ${r.type === "ai" ? "AI" : "Plagiarisme"}`,
                                `${r.initialScore}% → ${r.targetScore}%`,
                              ],
                            ]),
                          ]
                        : []),
                    ]
                )
                  .concat([["WhatsApp", `+${order.phone}`]])
                  .map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="mb-1.5 text-xs font-medium tracking-wide text-subtle uppercase">
                        {label}
                      </dt>
                      <dd className="leading-6 break-words">{value}</dd>
                    </div>
                  ))}
              </dl>
              {details.kind === "document" && details.filters.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {details.filters.map((f) => (
                    <span
                      key={f}
                      className="rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-800"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              )}
            </details>
            {status === "pending" && !gateway && (
              <div className="flex gap-3 rounded-xl bg-surface p-4 text-sm leading-6">
                <Clock3 className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                  <p className="font-medium">
                    Selesaikan pembayaran dalam{" "}
                    <span className="tabular-nums">{remaining}</span>
                  </p>
                  <p className="text-subtle">
                    Pesanan diproses setelah pembayaran terverifikasi.
                  </p>
                </div>
              </div>
            )}
            {status === "processing" && isMarket && (
              <div role="status" className="rounded-2xl bg-orange-50 p-5">
                <LoaderCircle className="mb-3 size-7 animate-spin text-primary" />
                <h3 className="font-semibold">Sedang diproses</h3>
                <p className="mt-2 text-sm leading-6 text-subtle">
                  Akun sedang disiapkan admin (biasanya 1–30 menit, maksimal 3
                  jam). Detail akun akan dikirim melalui WhatsApp &amp; email.
                </p>
              </div>
            )}
            {status === "processing" && details.kind === "paraphrase" && (
              <div
                role="status"
                className="rounded-2xl border border-orange-200 bg-orange-50 p-5 text-sm leading-6"
              >
                Kalau sudah selesai, hasilnya akan langsung dikirim ke WhatsApp
                kamu!
                {live && details.schedule ? (
                  <dl className="mt-3 space-y-1 text-xs text-subtle">
                    {[
                      ["Estimasi selesai", details.schedule.deadlineAt],
                      ["Dibayar", details.schedule.paidAt],
                      ["Tim mulai", details.schedule.startedAt],
                    ].map(([label, at]) => (
                      <div key={label} className="flex justify-between gap-4">
                        <dt>{label}</dt>
                        <dd className="text-right font-medium text-black">
                          {at ? `${wib(at)} WIB` : "Menunggu"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-2 text-xs text-subtle">
                    Estimasi dihitung setelah pembayaran terverifikasi dan
                    dokumen lengkap. Ini simulasi; belum ada pengiriman
                    WhatsApp.
                  </p>
                )}
              </div>
            )}
            {status === "completed" && (
              <div role="status" className="rounded-2xl bg-emerald-50 p-5">
                <CheckCircle2 className="mb-3 size-8 text-emerald-600" />
                <h3 className="font-semibold">
                  {isMarket
                    ? `Sudah dikirimkan melalui ${deliveredVia}`
                    : "Hasil dokumen siap"}
                </h3>
                <p className="mt-2 text-sm leading-6 text-emerald-900">
                  {isMarket
                    ? details.kind === "marketplace" && details.delivery
                      ? `Detail akun sudah dikirim ke ${deliveredVia} pada ${wib(details.delivery.sentAt)} WIB. Demi keamanan, detail akun tidak ditampilkan di halaman ini.`
                      : "Silakan login dan nikmati layananmu."
                    : live &&
                        details.kind === "document" &&
                        details.score != null
                      ? `Skor ${details.slug === "cek-ai" ? "AI" : "similarity"}: ${details.score}%. Unduh laporan lengkapnya di bawah.`
                      : "Kamu dapat mengunduh hasil setelah laporan tersedia dari layanan pemrosesan."}
                </p>
                {live && details.kind === "marketplace" && details.delivery && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Button
                      variant="outline"
                      size="pill"
                      disabled={busy || cooldownLeft > 0}
                      onClick={() => void resendDelivery()}
                    >
                      {busy
                        ? "Mengirim…"
                        : cooldownLeft > 0
                          ? `Kirim ulang (${String(Math.floor(cooldownLeft / 60)).padStart(2, "0")}:${String(cooldownLeft % 60).padStart(2, "0")})`
                          : "Kirim ulang"}
                    </Button>
                    {resent && (
                      <span role="status" className="text-xs text-emerald-800">
                        Detail akun dikirim ulang ke {deliveredVia}.
                      </span>
                    )}
                  </div>
                )}
                {!live && (
                  <p className="mt-3 text-xs leading-5 text-emerald-800">
                    Ini tampilan status selesai untuk pratinjau.{" "}
                    {isMarket
                      ? "Belum ada akun yang dikirimkan."
                      : "Belum ada dokumen yang diproses atau laporan asli."}
                  </p>
                )}
              </div>
            )}
            {docFailed && details.kind === "document" && (
              <div role="status" className="rounded-2xl bg-red-50 p-5">
                <XCircle className="mb-3 size-7 text-red-600" />
                <h3 className="font-semibold">Dokumen belum bisa diproses</h3>
                {details.failReason && (
                  <p className="mt-2 text-sm leading-6">
                    Alasan: {details.failReason}
                  </p>
                )}
                <p className="mt-2 text-sm leading-6 text-subtle">
                  {canResubmit
                    ? `Pembayaran kamu tetap aman. Unggah ulang dokumen tanpa biaya tambahan (sisa ${details.retriesLeft}x).`
                    : `Batas unggah ulang sudah habis. Hubungi CS Ngampus dengan nomor pesanan ${order.id} agar kami bantu cek manual.`}
                </p>
                {canResubmit && captcha.required && (
                  <Turnstile {...captcha.widget} />
                )}
                {canResubmit && (
                  <label className="mt-4 inline-flex cursor-pointer items-center justify-center rounded-full bg-primary px-5 py-3 text-sm font-semibold text-white">
                    {busy ? "Mengunggah…" : "Unggah ulang dokumen"}
                    <input
                      type="file"
                      className="sr-only"
                      disabled={busy || !captcha.ready}
                      accept={
                        details.slug === "cek-ai"
                          ? AI_CHECK_ACCEPT
                          : ".pdf,application/pdf"
                      }
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        event.target.value = ""
                        if (file) void resubmit(file)
                      }}
                    />
                  </label>
                )}
              </div>
            )}
            {terminal && !docFailed && (
              <div role="status" className="rounded-2xl bg-red-50 p-5">
                <XCircle className="mb-3 size-7 text-red-600" />
                <h3 className="font-semibold">{statusLabels[status]}</h3>
                <p className="mt-2 text-sm leading-6 text-subtle">
                  {status === "expired"
                    ? "Batas waktu pembayaran telah habis."
                    : status === "cancelled"
                      ? "Pesanan ini tidak dilanjutkan."
                      : "Pembayaran tidak berhasil diselesaikan."}{" "}
                  Kembali ke layanan untuk membuat pesanan baru.
                </p>
              </div>
            )}
            {status === "completed" && !isMarket && (
              <>
                <Button
                  disabled={!canDownload || busy}
                  onClick={() => void downloadResult()}
                  className="h-12 w-full rounded-full"
                >
                  {["plagiarisme", "turnitin"].includes(details.slug)
                    ? "Unduh Laporan Plagiasi"
                    : details.slug === "cek-ai"
                      ? "Unduh Laporan AI"
                      : "Unduh Hasil Parafrase"}
                </Button>
                {live &&
                  details.kind === "paraphrase" &&
                  details.hasResultReport && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() => void downloadResult("report")}
                      className="h-12 w-full rounded-full"
                    >
                      {/* Combined orders delivered before the split hold both reports in one PDF. */}
                      {details.service === "combined" &&
                      !details.hasResultAiReport
                        ? "Unduh Laporan Pengecekan Akhir"
                        : "Unduh Laporan Plagiarisme Akhir"}
                    </Button>
                  )}
                {live &&
                  details.kind === "paraphrase" &&
                  details.hasResultAiReport && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() => void downloadResult("ai_report")}
                      className="h-12 w-full rounded-full"
                    >
                      Unduh Laporan AI Akhir
                    </Button>
                  )}
                {live &&
                  details.kind === "document" &&
                  ["plagiarisme", "turnitin"].includes(details.slug) &&
                  details.hasReceipt && (
                    <Button
                      disabled={busy}
                      variant="outline"
                      onClick={() => void downloadResult("receipt")}
                      className="h-12 w-full rounded-full"
                    >
                      Unduh Digital Receipt
                    </Button>
                  )}
                {!canDownload && (
                  <p className="-mt-3 text-center text-xs text-subtle">
                    {live && details.kind === "document"
                      ? "Laporan sudah tidak tersimpan. Hubungi CS Ngampus jika masih membutuhkannya."
                      : "Unduhan aktif saat backend menyediakan hasil asli."}
                  </p>
                )}
                {canDownload &&
                  details.kind === "document" &&
                  details.resultExpiresAt && (
                    <p className="-mt-3 text-center text-xs text-subtle">
                      Unduh sebelum {wib(details.resultExpiresAt)} WIB. Setelah
                      itu laporan dihapus otomatis.
                    </p>
                  )}
                {details.slug !== "parafrase-manual" && (
                  <Link
                    href="/cek-plagiarisme/parafrase-manual"
                    className="flex items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm font-semibold text-orange-900"
                  >
                    Butuh Parafrase Manual?
                    <ArrowRight className="size-5 shrink-0" />
                  </Link>
                )}
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}
          </div>
        </article>
        <aside className="flex min-w-0 flex-col gap-5 rounded-3xl border border-line bg-white p-6 lg:sticky lg:top-24">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-orange-50 p-2.5 text-primary">
              {isMarket ? (
                <ShoppingBag className="size-5" />
              ) : (
                <FileText className="size-5" />
              )}
            </span>
            <h2 className="font-semibold">Ringkasan pembayaran</h2>
          </div>
          {details.kind === "paraphrase" && (
            <PriceBreakdown
              price={calculateParaphrasePrice(details, details.rates)}
            />
          )}
          <dl className="space-y-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-subtle">Metode</dt>
              <dd>QRIS</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-subtle">Harga layanan</dt>
              <dd>{rupiah(order.amount)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-t border-line pt-4">
              <dt className="font-semibold">
                {status === "processing" || status === "completed"
                  ? "Total dibayar"
                  : "Total bayar"}
              </dt>
              <dd className="text-xl font-semibold text-primary">
                {rupiah(order.amount)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-5 text-subtle">
            {live
              ? status === "processing" || status === "completed"
                ? "Pembayaran sudah diterima. Simpan nomor pesanan untuk melihat perkembangannya."
                : "Periksa total pembayaran sebelum mengonfirmasi di aplikasi bank atau e-wallet."
              : "Total pratinjau. Biaya gateway, jika ada, akan dihitung dan ditampilkan oleh backend sebelum pembayaran."}
          </p>
          {status === "pending" && !gateway && (
            <>
              <Button
                disabled={busy}
                onClick={openPayment}
                className="h-12 rounded-full"
              >
                <QrCode className="size-4" />
                {busy ? "Membuka…" : "Bayar sekarang"}
              </Button>
              <Button
                variant="outline"
                size="pill"
                onClick={() => transition("cancelled")}
              >
                Batalkan pesanan
              </Button>
            </>
          )}
          {status === "pending" && gateway && live && (
            <Button
              variant="outline"
              size="pill"
              disabled={busy}
              onClick={() => transition("cancelled")}
            >
              Batalkan pesanan
            </Button>
          )}
          {terminal && !canResubmit && (
            <Button asChild size="pill">
              <Link href={orderBackHref(order)}>Buat pesanan baru</Link>
            </Button>
          )}
          {!live &&
            ((status === "pending" && gateway) || status === "processing") && (
              <div className="flex flex-col gap-3 border-t border-dashed border-line pt-4">
                <p className="text-xs font-semibold text-subtle">
                  KONTROL PRATINJAU
                </p>
                <Button
                  size="pill"
                  onClick={() =>
                    transition(
                      status === "pending" ? "processing" : "completed"
                    )
                  }
                >
                  {status === "pending"
                    ? "Simulasikan pembayaran berhasil"
                    : "Simulasikan pesanan selesai"}
                </Button>
                {status === "pending" && (
                  <>
                    <Button
                      variant="outline"
                      size="pill"
                      onClick={() => transition("failed")}
                    >
                      Simulasikan gagal
                    </Button>
                    <button
                      type="button"
                      className="text-xs text-subtle underline"
                      onClick={() => transition("expired")}
                    >
                      Simulasikan kedaluwarsa
                    </button>
                  </>
                )}
                <p className="text-xs leading-5 text-subtle">
                  Pada transaksi nyata, status diperbarui oleh server setelah
                  verifikasi.
                </p>
              </div>
            )}
        </aside>
      </div>
    </section>
  )
}
