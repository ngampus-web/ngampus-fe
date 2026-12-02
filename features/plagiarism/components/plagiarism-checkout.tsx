"use client"
import { notify } from "@/lib/toast"
import { RequestError, UserFacingError } from "@/lib/errors"

import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Info,
  Loader2,
  Phone,
  Upload,
} from "lucide-react"
import { useId, useRef, useState } from "react"

import { Breadcrumb } from "@/components/layout/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  aiCheckNoticeTitle,
  plagiarismCheckout,
  plagiarismFilters,
  plagiarismNoticeTitle,
  type PlagiarismService,
} from "@/features/plagiarism/data/plagiarism"
import {
  aiCheckNoticeBody,
  documentConfig,
  turnitinNoticeBody,
  type DocumentConfig,
} from "@/features/plagiarism/services/document-config"

import { countPdfWords } from "@/features/plagiarism/services/pdf-word-count"
import {
  AI_CHECK_ACCEPT,
  analyzeDocument,
  documentMime,
  isAiCheckFile,
  quoteAiCheck,
  type AiCheckPricing,
} from "@/features/plagiarism/services/document-file"
import { filesApi } from "@/lib/api/endpoints/files"
import { ordersApi } from "@/lib/api/endpoints/orders"
import {
  type AppliedPromo,
  PromoField,
} from "@/features/payment/components/promo-field"
import { Turnstile } from "@/features/auth/components/turnstile"
import { useGuestTurnstile } from "@/features/auth/hooks/use-guest-turnstile"
import {
  localPhone,
  useProfileAutofill,
} from "@/features/auth/hooks/use-profile-autofill"

import type { OrderDraft } from "@/features/payment/types"

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(bytes / 1024, 0.1).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function rupiah(value: number) {
  return `Rp ${value.toLocaleString("id-ID")}`
}

const num = (value: number) => value.toLocaleString("id-ID")

/** Problem with the local count against Cek AI limits, if any. */
function aiLimitError(
  p: AiCheckPricing,
  words: number | null,
  chars: number | null
) {
  if (words !== null && words < p.minWords)
    return `Dokumen minimal ${num(p.minWords)} kata.`
  if (chars !== null && chars > p.maxChars)
    return `Dokumen melebihi batas ${num(p.maxChars)} karakter.`
  return null
}

export function PlagiarismCheckout({
  service,
  config = documentConfig,
  onCheckout,
}: {
  service: PlagiarismService
  config?: DocumentConfig
  onCheckout: (draft: OrderDraft) => Promise<void>
}) {
  const aiPricing = config.aiCheck
  const plagiarisme = config.turnitin
  const uploadId = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  const formId = useId()
  const inFlight = useRef(false)
  const captcha = useGuestTurnstile()
  const [busy, setBusy] = useState(false)
  const [payError, setPayError] = useState("")
  const isAi = service.slug === "cek-ai"
  const maxWords =
    service.slug === "plagiarisme" ? plagiarisme.maxWords : Infinity
  // Uploaded once per picked file, so a retried checkout reuses it; guests
  // keep the upload token that proves the file.
  const uploaded = useRef(new WeakMap<File, string>())
  const [uploadToken, setUploadToken] = useState<string>()
  const showPayError = (message: string) =>
    setPayError(notify.error(new UserFacingError(message)))

  /** Uploads the picked file once; checkout and the promo quote reuse it. */
  async function ensureUploaded(picked: File) {
    let token = uploadToken
    let fileId = uploaded.current.get(picked)
    if (!fileId) {
      const res = await filesApi.upload(
        picked,
        "doc_check_source",
        documentMime(picked),
        token,
        token ? undefined : captcha.consume()
      )
      if (!res.success) throw new RequestError(res.error)
      fileId = res.data.id
      token = res.data.uploadToken ?? token
      setUploadToken(token)
      uploaded.current.set(picked, fileId)
    }
    return { fileId, token }
  }

  const [promoInput, setPromoInput] = useState("")
  const [promo, setPromo] = useState<
    (AppliedPromo & { file: File; subtotal: number; total: number }) | null
  >(null)
  const [promoError, setPromoError] = useState("")
  const [promoBusy, setPromoBusy] = useState(false)

  /** The discount needs the uploaded document: the server prices that file. */
  async function applyPromo() {
    const code = promoInput.trim().toUpperCase()
    if (!code || promoBusy) return
    const reason = !file
      ? "Unggah dokumen dulu untuk menghitung potongan."
      : wordCount === undefined
        ? "Tunggu pemeriksaan dokumen selesai."
        : limitError
          ? limitError
          : !uploadToken && !captcha.ready
            ? "Selesaikan verifikasi keamanan di ringkasan pembayaran dulu."
            : ""
    if (reason || !file) return setPromoError(reason)
    const kind = isAi ? "ai_check" : "turnitin"
    setPromoBusy(true)
    setPromoError("")
    try {
      const { fileId, token } = await ensureUploaded(file)
      const res = await ordersApi.quote(
        { kind, fileId, promoCode: code },
        token
      )
      if (!res.success) {
        notify.error(res.error)
        return setPromoError(res.error.message)
      }
      notify.success("Kode promo berhasil digunakan.")
      setPromo({
        code,
        discount: res.data.discount,
        file,
        subtotal: res.data.subtotal,
        total: res.data.total,
      })
    } catch (error) {
      setPromoError(notify.error(error, "Kode promo belum bisa dicek."))
    } finally {
      setPromoBusy(false)
    }
  }

  function removePromo() {
    notify.success("Kode promo dilepas.")
    setPromo(null)
    setPromoError("")
  }

  async function checkout() {
    if (inFlight.current) return
    setPayError("")
    if (!file) {
      showPayError(
        isAi
          ? "Pilih dokumen terlebih dahulu."
          : "Pilih dokumen PDF terlebih dahulu."
      )
      return
    }
    if (wordCount === undefined) {
      setPayError(
        notify.error(new UserFacingError("Tunggu pemeriksaan dokumen selesai."))
      )
      return
    }
    if (wordCount && wordCount > maxWords) {
      showPayError(
        `Dokumen melebihi batas ${maxWords.toLocaleString("id-ID")} kata.`
      )
      return
    }
    const limit = isAi ? aiLimitError(aiPricing, wordCount, charCount) : null
    if (limit) {
      setPayError(notify.error(new UserFacingError(limit)))
      return
    }
    const slug = service.slug
    if (
      slug !== "plagiarisme" &&
      slug !== "cek-ai" &&
      slug !== "parafrase-manual"
    )
      return
    if (
      service.filters &&
      checked["exclude-matches"] &&
      (!Number.isFinite(Number(excludeAmount)) ||
        Number(excludeAmount) <= 0 ||
        !Number.isInteger(Number(excludeAmount)) ||
        Number(excludeAmount) > 60000)
    ) {
      showPayError(
        "Isi batas Exclude Small Matches berupa jumlah kata (1–60.000)."
      )
      return
    }
    inFlight.current = true
    setBusy(true)
    try {
      const { fileId, token: sessionToken } = await ensureUploaded(file)
      await onCheckout({
        phone,
        amount: activePromo?.total ?? price ?? aiPricing.startingPrice,
        promoCode: activePromo?.code ?? (promoInput.trim() || undefined),
        uploadToken: sessionToken,
        details: {
          kind: "document",
          excludeQuotes: !!checked["sumber-kutipan"],
          excludeBibliography: !!checked["daftar-pustaka"],
          excludeSmallMatches: !!checked["exclude-matches"],
          excludeMatchesWords: checked["exclude-matches"]
            ? Number(excludeAmount)
            : undefined,
          slug,
          title: service.title,
          fileName: file.name,
          fileSize: file.size,
          fileId,
          filters: service.filters
            ? plagiarismFilters
                .filter((f) => checked[f.id])
                .map((f) =>
                  f.id === "exclude-matches"
                    ? `${f.title}: ${excludeAmount} kata`
                    : f.title
                )
            : [],
        },
      })
    } catch (error) {
      setPayError(
        notify.error(
          error,
          "Pesanan tidak dapat dibuat. Periksa kembali data pesanan."
        )
      )
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  const [phone, setPhone] = useState("")
  useProfileAutofill((user) => setPhone((v) => v || localPhone(user.phone)))
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      plagiarismFilters.map((filter) => [filter.id, filter.defaultChecked])
    )
  )
  const [file, setFile] = useState<File | null>(null)
  const [wordCount, setWordCount] = useState<number | null | undefined>(null)
  const [charCount, setCharCount] = useState<number | null>(null)
  const wordRequest = useRef(0)
  const [excludeAmount, setExcludeAmount] = useState("8")
  // Cek AI has no price until the document is counted and within limits.
  const limitError =
    isAi && wordCount ? aiLimitError(aiPricing, wordCount, charCount) : null
  const quote =
    isAi && wordCount && !limitError ? quoteAiCheck(aiPricing, wordCount) : null
  const price = isAi ? (quote?.total ?? null) : plagiarisme.startingPrice
  // A promo quote is tied to the file it priced; another file needs a new one.
  const activePromo = promo && promo.file === file ? promo : null
  // A free code covers everything: the server pays the order on the spot.
  const isFree = !!activePromo && activePromo.total === 0
  const notice =
    service.slug === "plagiarisme"
      ? { title: plagiarismNoticeTitle, body: turnitinNoticeBody(plagiarisme) }
      : service.slug === "cek-ai"
        ? { title: aiCheckNoticeTitle, body: aiCheckNoticeBody(aiPricing) }
        : null

  return (
    <>
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/" },
          { label: "Plagiarisme Checker", href: "/cek-plagiarisme" },
          { label: service.title },
        ]}
      />
      <section className="mx-auto grid w-full max-w-[1180px] items-start gap-6 px-5 py-8 md:px-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8 lg:py-12">
        <div className="flex flex-col gap-3 lg:col-span-2 lg:mb-2">
          <span className="flex items-center gap-2 text-xs font-semibold tracking-widest text-primary">
            <FileText className="size-4" aria-hidden /> CEK DOKUMEN
          </span>
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.035em] text-plum-900 md:text-[36px]">
            {service.slug === "plagiarisme" ? "Cek Plagiarisme" : service.title}
          </h1>
          <p className="max-w-[640px] text-sm leading-6 tracking-[-0.02em] text-subtle md:text-base">
            {service.description}
          </p>
        </div>
        <form
          className="flex min-w-0 flex-col gap-5"
          id={formId}
          onSubmit={(event) => {
            event.preventDefault()
            void checkout()
          }}
        >
          <section
            aria-label="Unggah dokumen"
            className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
          >
            <FormStep
              number={1}
              title="Unggah dokumenmu"
              description="Pilih file yang ingin kamu periksa."
            />
            <div
              className={`flex min-h-56 min-w-0 flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors ${file ? "border-primary/40 bg-primary/5" : "border-line bg-surface/60"}`}
            >
              <span className="relative flex size-14 items-center justify-center rounded-2xl bg-white text-primary shadow-sm">
                {wordCount === undefined ? (
                  <Loader2 className="size-6 animate-spin" aria-hidden />
                ) : file ? (
                  <FileText className="size-6" aria-hidden />
                ) : (
                  <Upload className="size-6" aria-hidden />
                )}
                {file && wordCount !== undefined && !payError && (
                  <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Check className="size-3" aria-hidden />
                  </span>
                )}
              </span>
              <div className="w-full min-w-0 space-y-1" aria-live="polite">
                <p className="text-sm font-semibold wrap-anywhere text-plum-900">
                  {file ? file.name : "Mulai dari dokumen yang mau dicek"}
                </p>
                <p className="text-xs leading-5 text-subtle">
                  {file ? (
                    <>
                      {formatSize(file.size)} ·{" "}
                      {wordCount === undefined
                        ? "Menghitung kata…"
                        : wordCount === null
                          ? "Jumlah kata belum terbaca"
                          : `${num(wordCount)} kata`}
                    </>
                  ) : (
                    <>
                      {isAi ? "PDF, DOCX, DOC, atau TXT" : "Format PDF"} · Maks.{" "}
                      {isAi ? aiPricing.maxSizeMb : plagiarisme.maxSizeMb} MB
                    </>
                  )}
                </p>
              </div>
              <Button
                type="button"
                size="pill"
                onClick={() => fileInput.current?.click()}
                className="gap-2"
              >
                <Upload className="size-4" aria-hidden />
                {file ? "Ganti dokumen" : "Pilih dokumen"}
              </Button>
            </div>
            <input
              ref={fileInput}
              id={uploadId}
              aria-label="Pilih dokumen"
              type="file"
              accept={isAi ? AI_CHECK_ACCEPT : ".pdf,application/pdf"}
              className="hidden"
              onChange={(event) => {
                const next = event.target.files?.[0] ?? null
                const request = wordRequest.current + 1
                wordRequest.current = request
                setPayError("")
                const maxMb = isAi ? aiPricing.maxSizeMb : plagiarisme.maxSizeMb
                if (
                  next &&
                  (!(isAi
                    ? isAiCheckFile(next)
                    : next.name.toLowerCase().endsWith(".pdf")) ||
                    next.size === 0 ||
                    next.size > maxMb * 1024 * 1024)
                ) {
                  setFile(null)
                  setWordCount(null)
                  setPayError(
                    isAi
                      ? `Gunakan file PDF, DOCX, DOC, atau TXT yang tidak kosong dengan ukuran maksimal ${aiPricing.maxSizeMb} MB.`
                      : `Gunakan PDF yang tidak kosong dengan ukuran maksimal ${plagiarisme.maxSizeMb} MB.`
                  )
                  event.target.value = ""
                  return
                }
                setFile(next)
                setCharCount(null)
                if (!next) {
                  setWordCount(null)
                  return
                }
                setWordCount(undefined)
                ;(isAi
                  ? analyzeDocument(next)
                  : countPdfWords(next).then((words) => ({
                      words,
                      chars: null,
                    }))
                )
                  .then((stats) => {
                    if (wordRequest.current !== request) return
                    setWordCount(stats?.words ?? null)
                    setCharCount(stats?.chars ?? null)
                    if (isAi && stats)
                      setPayError(
                        aiLimitError(aiPricing, stats.words, stats.chars) ?? ""
                      )
                  })
                  .catch((error: unknown) => {
                    if (wordRequest.current === request) {
                      setWordCount(null)
                      setPayError(
                        notify.error(
                          error,
                          "Dokumen tidak dapat dibaca. Coba gunakan file lain."
                        )
                      )
                    }
                  })
              }}
            />
            {notice && (
              <details className="group rounded-xl border border-line bg-surface/60 px-4 py-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                  <Info className="size-4 shrink-0 text-primary" aria-hidden />
                  Ketentuan dokumen
                  <ChevronDown
                    className="ml-auto size-4 shrink-0 transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <p className="mt-3 text-sm leading-6 text-subtle">
                  {notice.body}
                </p>
              </details>
            )}
          </section>
          <section
            aria-label="Kontak pesanan"
            className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 sm:p-6"
          >
            <FormStep
              number={2}
              title="Ke mana kabar pesananmu dikirim?"
              description="Gunakan nomor WhatsApp yang aktif."
            />
            <label className="flex flex-col gap-2 text-sm font-medium tracking-[-0.02em]">
              Nomor WhatsApp
              <span className="relative">
                <Phone
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-subtle"
                  aria-hidden
                />
                <input
                  type="tel"
                  aria-describedby={`${formId}-phone-hint`}
                  required
                  name="phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Contoh: 081234567890"
                  autoComplete="tel"
                  className="h-12 w-full rounded-xl border border-line bg-white pr-4 pl-11 text-base tracking-[-0.02em] outline-none placeholder:text-subtle focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/10"
                />
              </span>
            </label>
            <p
              id={`${formId}-phone-hint`}
              className="-mt-3 text-xs leading-5 text-subtle"
            >
              Informasi pesanan akan dikirim ke nomor ini. Pastikan nomornya
              sudah benar, ya.
            </p>
          </section>
          {service.filters && (
            <fieldset className="flex min-w-0 flex-col gap-4 rounded-2xl border border-line bg-white p-5 sm:p-6">
              <legend className="sr-only">Pengaturan pengecekan</legend>
              <FormStep
                number={3}
                title="Atur pengecekan"
                description="Pilih bagian yang ingin diabaikan dari hasil similarity."
              />
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {plagiarismFilters.map((filter) => {
                  const isChecked = checked[filter.id]
                  return (
                    <label
                      key={filter.id}
                      className={`flex min-w-0 cursor-pointer gap-3 rounded-xl border p-4 transition-colors focus-within:ring-3 focus-within:ring-primary/15 ${isChecked ? "border-primary/50 bg-primary/5" : "border-line hover:border-primary/40"}`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() =>
                          setChecked((current) => ({
                            ...current,
                            [filter.id]: !current[filter.id],
                          }))
                        }
                        className="mt-0.5 size-4 shrink-0 accent-primary"
                      />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold tracking-[-0.02em]">
                          {filter.description}
                        </span>
                        <span className="text-xs leading-4 tracking-[-0.02em] text-subtle">
                          {filter.title}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
              {checked["exclude-matches"] && (
                <div className="flex flex-col gap-3 rounded-xl border border-line p-4">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-sm font-semibold tracking-[-0.02em]">
                      Kecualikan Sumber yang Kurang Dari
                    </p>
                    <p className="text-xs leading-4 tracking-[-0.02em] text-subtle">
                      Abaikan kecocokan di bawah batas minimum
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-4">
                    <input
                      type="number"
                      min={1}
                      max={60000}
                      step={1}
                      inputMode="numeric"
                      value={excludeAmount}
                      onChange={(event) => setExcludeAmount(event.target.value)}
                      aria-label="Batas minimum"
                      className="h-12 w-20 rounded-xl border border-line text-center text-base tracking-[-0.02em] outline-none focus-visible:border-primary"
                    />
                    <span className="text-sm">Kata</span>
                  </div>
                </div>
              )}
            </fieldset>
          )}
        </form>

        <aside
          aria-label="Ringkasan pembayaran"
          className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-[0_8px_32px_-12px_rgba(60,27,44,0.12)] sm:p-6 lg:sticky lg:top-24"
        >
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold tracking-[-0.02em]">
              Ringkasan pesanan
            </h2>
            <p className="text-sm tracking-[-0.02em] text-subtle">
              {service.summary}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-surface p-3">
            <FileText className="size-5 shrink-0" aria-hidden />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold tracking-[-0.02em]">
                {file?.name ?? plagiarismCheckout.emptyFile}
              </span>
              <span className="block text-xs tracking-[-0.02em] text-subtle">
                {file ? formatSize(file.size) : "—"}
              </span>
            </span>
          </div>
          <details className="group rounded-xl border border-line px-4 py-3">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
              Punya kode promo?
              <ChevronDown
                className="size-4 shrink-0 text-subtle transition-transform group-open:rotate-180"
                aria-hidden
              />
            </summary>
            <div className="mt-4">
              <PromoField
                value={promoInput}
                onChange={(v) => {
                  setPromoInput(v)
                  setPromoError("")
                }}
                applied={activePromo}
                error={
                  promoError ||
                  (promo && !activePromo
                    ? "Dokumen berubah. Klik Gunakan lagi untuk menerapkan kode promo."
                    : "")
                }
                busy={promoBusy}
                onApply={() => void applyPromo()}
                onRemove={removePromo}
              />
            </div>
          </details>
          {isAi ? (
            <AiCheckSummary
              pricing={aiPricing}
              words={wordCount}
              chars={charCount}
              hasFile={!!file}
              quote={quote}
              promo={activePromo}
            />
          ) : (
            <dl className="flex flex-col gap-3 text-sm tracking-[-0.02em]">
              <div className="flex items-center justify-between">
                <dt>Subtotal</dt>
                <dd>
                  {rupiah(activePromo?.subtotal ?? plagiarisme.startingPrice)}
                </dd>
              </div>
              <PromoRows promo={activePromo} />
              <div className="flex items-center justify-between gap-3 border-t border-line pt-4 font-semibold text-plum-900">
                <dt>Total Pembayaran</dt>
                <dd>
                  {rupiah(activePromo?.total ?? plagiarisme.startingPrice)}
                </dd>
              </div>
            </dl>
          )}
          {captcha.required && !uploadToken && (
            <Turnstile {...captcha.widget} />
          )}
          <Button
            type="submit"
            form={formId}
            disabled={
              !file ||
              busy ||
              (!uploadToken && !captcha.ready) ||
              wordCount === undefined ||
              !!limitError
            }
            size="pill-lg"
            className="w-full gap-2"
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {busy
              ? "Menyiapkan pesanan…"
              : isFree
                ? "Konfirmasi Pesanan Gratis"
                : "Lanjut ke pembayaran"}
            {!busy && <ArrowRight className="size-4" aria-hidden />}
          </Button>
          {!file && (
            <p className="-mt-2 text-center text-xs leading-5 text-subtle">
              Pilih dokumen terlebih dahulu untuk melanjutkan.
            </p>
          )}
          {isFree && (
            <p className="text-center text-xs leading-5 text-subtle">
              Kode promo menutup seluruh harga, jadi tidak ada pembayaran yang
              perlu dilakukan.
            </p>
          )}
          {payError && (
            <p role="alert" className="text-sm text-red-600">
              {payError}
            </p>
          )}
        </aside>
      </section>
    </>
  )
}

function FormStep({
  number,
  title,
  description,
}: {
  number: number
  title: string
  description: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
        {number}
      </span>
      <div className="min-w-0 space-y-1">
        <h2 className="text-base leading-6 font-semibold tracking-[-0.02em] text-plum-900">
          {title}
        </h2>
        <p className="text-sm leading-5 text-subtle">{description}</p>
      </div>
    </div>
  )
}

type PricedPromo = AppliedPromo & { subtotal: number; total: number }

/** Discount (and a service fee, if any) from the server quote. */
function PromoRows({ promo }: { promo: PricedPromo | null }) {
  if (!promo) return null
  const fee = promo.total - (promo.subtotal - promo.discount)
  return (
    <>
      <div className="flex items-center justify-between text-emerald-600">
        <dt>Diskon ({promo.code})</dt>
        <dd>−{rupiah(promo.discount)}</dd>
      </div>
      {fee > 0 && (
        <div className="flex items-center justify-between">
          <dt>Biaya layanan</dt>
          <dd>{rupiah(fee)}</dd>
        </div>
      )}
    </>
  )
}

function AiCheckSummary({
  pricing,
  words,
  chars,
  hasFile,
  quote,
  promo,
}: {
  pricing: AiCheckPricing
  words: number | null | undefined
  chars: number | null
  hasFile: boolean
  quote: ReturnType<typeof quoteAiCheck> | null
  promo: PricedPromo | null
}) {
  const counting = hasFile && words === undefined
  const overChars = chars !== null && chars > pricing.maxChars
  const dash = counting ? "Menghitung…" : "–"
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col gap-3 text-sm tracking-[-0.02em]">
        <div className="flex items-center justify-between">
          <dt>Jumlah kata</dt>
          <dd>{words ? num(words) : dash}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt>Karakter</dt>
          <dd className={overChars ? "font-medium text-red-600" : undefined}>
            {chars !== null ? `${num(chars)} / ${num(pricing.maxChars)}` : dash}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt>Cek AI (s.d. {num(pricing.baseWords)} kata)</dt>
          <dd>{quote ? rupiah(quote.base) : "–"}</dd>
        </div>
        {quote && quote.extra > 0 && (
          <div className="flex items-center justify-between">
            <dt>Tambahan {num(quote.extraWords)} kata</dt>
            <dd>{rupiah(quote.extra)}</dd>
          </div>
        )}
        <PromoRows promo={promo} />
        <div className="flex items-center justify-between border-t border-line pt-3 font-semibold">
          <dt>Total Pembayaran</dt>
          <dd>
            {promo ? rupiah(promo.total) : quote ? rupiah(quote.total) : "–"}
          </dd>
        </div>
      </dl>
      <p className="flex gap-2 text-xs leading-5 tracking-[-0.02em] text-subtle">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        {hasFile && !counting && words === null
          ? "Jumlah kata file DOC dihitung setelah dokumen diunggah; total final mengikuti hitungan tersebut."
          : `Harga mengikuti jumlah kata: ${rupiah(pricing.startingPrice)} s.d. ${num(pricing.baseWords)} kata, +${rupiah(pricing.stepPrice)} per ${num(pricing.stepWords)} kata berikutnya. Minimal ${num(pricing.minWords)} kata, maksimal ${num(pricing.maxChars)} karakter.`}
      </p>
    </div>
  )
}
