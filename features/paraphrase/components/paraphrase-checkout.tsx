"use client"
import { notify } from "@/lib/toast"
import { RequestError, UserFacingError } from "@/lib/errors"

import { useId, useRef, useState, type ReactNode } from "react"
import {
  ArrowRight,
  FileText,
  Upload,
  Clock3,
  MessageCircle,
} from "lucide-react"
import { Breadcrumb } from "@/components/layout/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { OrderDraft } from "@/features/payment/types"
import { filesApi } from "@/lib/api/endpoints/files"
import { Turnstile } from "@/features/auth/components/turnstile"
import { useGuestTurnstile } from "@/features/auth/hooks/use-guest-turnstile"
import {
  localPhone,
  useProfileAutofill,
} from "@/features/auth/hooks/use-profile-autofill"
import type { FilePurpose } from "@/types/api"
import { formatFileSize, rupiah } from "@/features/payment/services/order-rules"
import { paraphraseServices, turnaroundOptions } from "../options"
import type { ParaphraseDetails, ParaphraseKind, Turnaround } from "../types"
import { countDocxWords } from "../services/docx-word-count"
import { detectReportScore } from "../services/report-score"
import { validateFile, validateParaphrase } from "../services/validation"

import {
  calculateParaphrasePrice,
  paraphraseRates,
  type ParaphraseRates,
} from "../services/pricing"
import { PriceBreakdown } from "./price-breakdown"

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

/** Uploads once per picked file; a retry after an error reuses the ids. */
/** Uploads of one checkout; guests share one upload token across files. */
type UploadSession = { files: WeakMap<File, string>; token?: string }

async function uploadOnce(
  session: UploadSession,
  file: File,
  purpose: FilePurpose,
  turnstileToken?: string
) {
  const cached = session.files.get(file)
  if (cached) return cached
  const res = await filesApi.upload(
    file,
    purpose,
    file.type ||
      (purpose === "paraphrase_source" ? DOCX_MIME : "application/pdf"),
    session.token,
    turnstileToken
  )
  if (!res.success) throw new RequestError(res.error)
  session.token = res.data.uploadToken ?? session.token
  session.files.set(file, res.data.id)
  return res.data.id
}

const inputStyle =
  "min-h-12 w-full min-w-0 rounded-xl border border-line bg-white px-4 py-3 text-base outline-none placeholder:text-subtle focus:border-primary focus:ring-3 focus:ring-primary/10 disabled:bg-surface sm:text-sm"
function Section({
  number,
  title,
  children,
}: {
  number: number
  title: string
  children: ReactNode
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 className="mb-5 flex items-start gap-3 text-base leading-8 font-semibold tracking-[-0.02em] text-plum-900">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}
function FilePicker({
  label,
  extension,
  maxFileMb,
  file,
  onSelect,
  status,
}: {
  label: string
  extension: "docx" | "pdf"
  maxFileMb: number
  file: File | null
  onSelect: (file: File | null) => void
  /** Shown under the file name, e.g. the score read from a report. */
  status?: ReactNode
}) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col">
      <label
        htmlFor={id}
        className={`flex min-h-60 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors focus-within:ring-3 focus-within:ring-primary/15 hover:border-primary/50 ${file ? "border-primary/40 bg-primary/5" : "border-line bg-surface/60"}`}
      >
        <span className="flex size-12 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
          <Upload className="size-5" aria-hidden />
        </span>
        <span className="text-sm font-semibold text-plum-900">{label}</span>
        {/* Keep long document names inside the upload card. */}
        <span
          className="block max-w-full text-xs leading-5 wrap-anywhere text-subtle"
          title={file?.name}
        >
          {file
            ? `${file.name} · ${formatFileSize(file.size)}`
            : `${extension.toUpperCase()} · Maksimal ${maxFileMb} MB`}
        </span>
        {/* Always takes its row, so cards with and without a file line up. */}
        <div className="flex min-h-6 max-w-full items-center justify-center">
          {file ? status : null}
        </div>
        <span className="inline-flex min-h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-white">
          {file ? "Ganti file" : "Pilih file"}
        </span>
        <input
          id={id}
          type="file"
          className="sr-only"
          accept={
            extension === "docx"
              ? ".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              : ".pdf,application/pdf"
          }
          onChange={(e) => {
            const next = e.target.files?.[0]
            if (next) onSelect(next)
            e.target.value = ""
          }}
        />
      </label>
      {/* Kept (hidden) without a file so both cards end at the same line. */}
      <button
        type="button"
        className={`mt-2 text-xs text-subtle underline ${file ? "" : "invisible"}`}
        disabled={!file}
        aria-hidden={!file}
        tabIndex={file ? 0 : -1}
        onClick={() => onSelect(null)}
      >
        Hapus {label.toLowerCase()}
      </button>
    </div>
  )
}
export function ParaphraseCheckout({
  onCheckout,
  rates = paraphraseRates,
}: {
  onCheckout: (draft: OrderDraft) => Promise<void>
  rates?: ParaphraseRates
}) {
  const id = useId()
  const [service, setService] = useState<ParaphraseKind>("turnitin")
  const [document, setDocument] = useState<File | null>(null)
  const [wordCount, setWordCount] = useState<number | null>(null)
  const [counting, setCounting] = useState(false)
  const [reports, setReports] = useState<
    Record<"turnitin" | "ai", File | null>
  >({ turnitin: null, ai: null })
  const [scores, setScores] = useState({ turnitin: "", ai: "" })
  const [detecting, setDetecting] = useState({ turnitin: false, ai: false })
  const [reportNotes, setReportNotes] = useState({ turnitin: "", ai: "" })
  /** Score read from each report PDF; null while unread or not found. */
  const [detected, setDetected] = useState<
    Record<"turnitin" | "ai", number | null>
  >({ turnitin: null, ai: null })
  const reportRequest = useRef({ turnitin: 0, ai: 0 })
  const [targets, setTargets] = useState({ turnitin: "10", ai: "10" })
  const [notes, setNotes] = useState("")
  const [language, setLanguage] = useState<"id" | "en">("id")
  const [field, setField] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  useProfileAutofill((user) => {
    setName((v) => v || user.name)
    setPhone((v) => v || localPhone(user.phone))
  })
  const [turnaround, setTurnaround] = useState<Turnaround>("relaxed")
  const [error, setError] = useState("")
  const [docError, setDocError] = useState("")
  const [busy, setBusy] = useState(false)
  const request = useRef(0)
  const inFlight = useRef(false)
  const captcha = useGuestTurnstile()
  const uploaded = useRef<UploadSession>({ files: new WeakMap() })
  const [hasUploadToken, setHasUploadToken] = useState(false)
  const reportTypes: ("turnitin" | "ai")[] =
    service === "combined" ? ["turnitin", "ai"] : [service]
  const selectedService = paraphraseServices.find((s) => s.id === service)!
  const selectedTime = turnaroundOptions.find((t) => t.id === turnaround)!
  let price = null
  try {
    price = calculateParaphrasePrice(
      {
        wordCount: wordCount ?? 0,
        service,
        turnaround,
        reports: reportTypes.map((type) => ({
          type,
          initialScore: scores[type].trim() ? Number(scores[type]) : NaN,
          targetScore: targets[type].trim() ? Number(targets[type]) : NaN,
        })),
      },
      rates
    )
  } catch {
    /* Incomplete/invalid input has no payable quote. */
  }
  async function selectDocument(next: File | null) {
    const current = ++request.current
    setError("")
    setDocError("")
    setDocument(null)
    setWordCount(null)
    setCounting(false)
    if (!next) return
    try {
      validateFile(next, "docx", rates.maxFileMb)
      setDocument(next)
      setCounting(true)
      const count = await countDocxWords(next)
      if (current === request.current) setWordCount(count)
    } catch (e) {
      if (current === request.current)
        setDocError(notify.error(e, "DOCX tidak dapat dibaca."))
    } finally {
      if (current === request.current) setCounting(false)
    }
  }
  async function selectReport(type: "turnitin" | "ai", next: File | null) {
    const current = ++reportRequest.current[type]
    setError("")
    setReportNotes((prev) => ({ ...prev, [type]: "" }))
    try {
      if (next) validateFile(next, "pdf", rates.maxFileMb)
    } catch (e) {
      setError(notify.error(e, "PDF tidak valid."))
      return
    }
    setReports((prev) => ({ ...prev, [type]: next }))
    setScores((prev) => ({ ...prev, [type]: "" }))
    setDetected((prev) => ({ ...prev, [type]: null }))
    if (!next) return
    setDetecting((prev) => ({ ...prev, [type]: true }))
    const found = await detectReportScore(next)
    if (current !== reportRequest.current[type]) return
    setDetecting((prev) => ({ ...prev, [type]: false }))
    const label = type === "ai" ? "AI" : "Plagiarisme"
    if (!found) {
      setReportNotes((prev) => ({
        ...prev,
        [type]: `Skor belum terbaca otomatis. Isi skor awal ${label} sesuai laporan.`,
      }))
      return
    }
    if (found.kind !== type) {
      setReports((prev) => ({ ...prev, [type]: null }))
      setError(
        notify.error(
          new UserFacingError(
            found.kind === "ai"
              ? `File ini terbaca sebagai laporan AI, bukan laporan ${label}. Pilih file yang sesuai.`
              : `File ini terbaca sebagai laporan Plagiarisme, bukan laporan ${label}. Pilih file yang sesuai.`
          )
        )
      )
      return
    }
    setScores((prev) => ({ ...prev, [type]: String(found.score) }))
    setDetected((prev) => ({ ...prev, [type]: found.score }))
    setReportNotes((prev) => ({
      ...prev,
      [type]:
        found.score <= rates.minTarget
          ? `Terbaca otomatis: ${found.score}%. Skor ini sudah di bawah batas minimal target ${rates.minTarget}%, jadi belum perlu parafrase.`
          : `Terbaca otomatis dari laporan: ${found.score}%. Ganti file laporan jika tidak sesuai.`,
    }))
  }
  async function submit() {
    if (inFlight.current) return
    setError("")
    if (!document || !wordCount || counting || docError) {
      setError(
        notify.error(
          new UserFacingError(
            "Pilih DOCX dan tunggu jumlah kata selesai dihitung."
          )
        )
      )
      return
    }
    if (reportTypes.some((type) => !reports[type])) {
      setError(
        notify.error(
          new UserFacingError(
            "Lengkapi laporan PDF untuk layanan yang dipilih."
          )
        )
      )
      return
    }
    const details: ParaphraseDetails = {
      kind: "paraphrase",
      slug: "parafrase-manual",
      title: selectedService.label,
      fileName: document.name,
      fileSize: document.size,
      wordCount,
      service,
      reports: reportTypes.map((type) => ({
        type,
        file: { name: reports[type]!.name, size: reports[type]!.size },
        initialScore: Number(scores[type]),
        targetScore: Number(targets[type]),
      })),
      notes: notes.trim(),
      language,
      field: field.trim(),
      customerName: name.trim(),
      turnaround,
      rates,
    }
    try {
      validateParaphrase(details)
      inFlight.current = true
      setBusy(true)
      // Login is optional; guest uploads are proven by the upload token.
      details.sourceFileId = await uploadOnce(
        uploaded.current,
        document,
        "paraphrase_source",
        uploaded.current.token ? undefined : captcha.consume()
      )
      setHasUploadToken(!!uploaded.current.token)
      for (const r of details.reports)
        r.fileId = await uploadOnce(
          uploaded.current,
          reports[r.type]!,
          "paraphrase_report"
        )
      await onCheckout({
        phone,
        amount: calculateParaphrasePrice(details, rates).total,
        details,
        uploadToken: uploaded.current.token,
      })
    } catch (e) {
      setError(notify.error(e, "Pesanan belum dapat dibuat."))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  return (
    <>
      <Breadcrumb
        items={[
          { label: "Beranda", href: "/" },
          { label: "Plagiarisme", href: "/cek-plagiarisme" },
          { label: "Parafrase Manual" },
        ]}
      />
      <article className="mx-auto w-full max-w-[1180px] px-5 py-8 md:px-10 lg:py-12">
        <div className="mb-8 max-w-2xl">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-widest text-primary uppercase">
            <FileText className="size-4" aria-hidden />
            Dikerjakan oleh tim Ngampus
          </p>
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.035em] text-plum-900 md:text-[36px]">
            Parafrase Manual
          </h1>
          <p className="mt-3 text-sm leading-6 text-subtle md:text-base">
            Ceritakan kebutuhanmu. Kami bantu merapikan tulisan dengan tetap
            menjaga makna dan konteksnya.
          </p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
          <form
            id={id}
            className="flex min-w-0 flex-col gap-5"
            onSubmit={(e) => {
              e.preventDefault()
              void submit()
            }}
          >
            <fieldset disabled={busy} className="contents">
              <Section number={1} title="Pilih kebutuhan parafrasemu">
                <div className="grid gap-3 sm:grid-cols-3">
                  {paraphraseServices.map((option) => (
                    <label
                      key={option.id}
                      className={`min-w-0 cursor-pointer rounded-xl border p-4 transition-colors focus-within:ring-3 focus-within:ring-primary/15 ${service === option.id ? "border-primary/50 bg-primary/5" : "border-line hover:border-primary/40"}`}
                    >
                      <input
                        className="mb-3 size-4 accent-primary"
                        type="radio"
                        name={`${id}-service`}
                        value={option.id}
                        checked={service === option.id}
                        onChange={() => {
                          setService(option.id)
                          setError("")
                        }}
                      />
                      <span className="block text-sm font-semibold text-plum-900">
                        {option.label}
                      </span>
                      <span className="mt-2 block text-xs leading-5 text-subtle">
                        {option.description}
                      </span>
                    </label>
                  ))}
                </div>
              </Section>
              <Section number={2} title="Unggah dokumen dan laporan">
                <p className="mb-4 text-sm leading-6 text-subtle">
                  Pilih dokumen asli dalam format DOCX dan laporan hasil
                  pengecekan dalam format PDF.
                </p>
                <div
                  className={`grid gap-4 sm:grid-cols-2 ${reportTypes.length > 1 ? "sm:[&>div:first-child]:col-span-2" : ""}`}
                >
                  <FilePicker
                    label="Dokumen asli"
                    extension="docx"
                    maxFileMb={rates.maxFileMb}
                    file={document}
                    onSelect={(next) => {
                      void selectDocument(next)
                    }}
                    status={
                      <span
                        className={
                          wordCount
                            ? "rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                            : "text-xs text-subtle"
                        }
                      >
                        {counting
                          ? "Menghitung kata…"
                          : wordCount
                            ? `${wordCount.toLocaleString("id-ID")} kata`
                            : "Jumlah kata tidak terbaca"}
                      </span>
                    }
                  />
                  {reportTypes.map((type) => (
                    <FilePicker
                      key={type}
                      label={`Laporan ${type === "ai" ? "AI" : "Plagiarisme"}`}
                      extension="pdf"
                      maxFileMb={rates.maxFileMb}
                      file={reports[type]}
                      onSelect={(next) => {
                        void selectReport(type, next)
                      }}
                      status={
                        <span
                          role="status"
                          data-testid={`detected-${type}`}
                          className={
                            detected[type] !== null
                              ? "rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                              : "text-xs text-subtle"
                          }
                        >
                          {detecting[type]
                            ? "Membaca skor…"
                            : detected[type] !== null
                              ? `Skor terdeteksi: ${detected[type]}%`
                              : "Skor tidak terbaca, isi manual"}
                        </span>
                      }
                    />
                  ))}
                </div>
                <div
                  role="status"
                  className="mt-4 flex items-center gap-3 rounded-xl bg-surface px-4 py-3 text-sm"
                >
                  <FileText className="size-4 text-primary" />
                  <span>
                    {counting
                      ? "Menghitung kata…"
                      : wordCount
                        ? `${wordCount.toLocaleString("id-ID")} kata`
                        : "Jumlah kata akan muncul setelah DOCX dipilih."}
                  </span>
                </div>
                {docError && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {docError}
                  </p>
                )}
              </Section>
              <Section number={3} title="Tentukan target parafrasemu">
                <p className="mb-5 text-sm leading-6 text-subtle">
                  Isi skor awal sesuai laporan PDF, lalu tentukan target yang
                  kamu butuhkan. Target minimal {rates.minTarget}% dan harus di
                  bawah skor awal.
                </p>
                <div className="space-y-5">
                  {reportTypes.map((type) => (
                    <fieldset key={type}>
                      <legend className="mb-3 text-sm font-semibold">
                        {type === "ai" ? "AI" : "Plagiarisme"}
                      </legend>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block min-w-0 space-y-2 text-sm font-medium">
                          <span>
                            Skor awal {type === "ai" ? "AI" : "Plagiarisme"} (%)
                          </span>
                          <input
                            className={`${inputStyle} read-only:cursor-default read-only:bg-surface read-only:text-subtle`}
                            type="number"
                            required
                            min="10.01"
                            max="100"
                            step="0.01"
                            placeholder="Contoh: 45"
                            value={scores[type]}
                            disabled={detecting[type]}
                            // A score read from the report is final: replace
                            // the PDF to change it. Only unread reports are typed.
                            readOnly={detected[type] !== null}
                            onChange={(e) => {
                              setScores((prev) => ({
                                ...prev,
                                [type]: e.target.value,
                              }))
                              setReportNotes((prev) => ({
                                ...prev,
                                [type]: "",
                              }))
                            }}
                          />
                          {(detecting[type] || reportNotes[type]) && (
                            <span
                              role="status"
                              className="block text-xs leading-5 text-subtle"
                            >
                              {detecting[type]
                                ? "Membaca skor dari laporan…"
                                : reportNotes[type]}
                            </span>
                          )}
                        </label>
                        <label className="block min-w-0 space-y-2 text-sm font-medium">
                          <span>
                            Target {type === "ai" ? "AI" : "Plagiarisme"} (%)
                          </span>
                          <input
                            className={inputStyle}
                            type="number"
                            required
                            min="10"
                            max="99.99"
                            step="0.01"
                            value={targets[type]}
                            onChange={(e) =>
                              setTargets((prev) => ({
                                ...prev,
                                [type]: e.target.value,
                              }))
                            }
                          />
                        </label>
                      </div>
                    </fieldset>
                  ))}
                </div>
                <label className="mt-6 block space-y-2 text-sm font-medium">
                  <span>
                    Ada catatan untuk tim Ngampus?{" "}
                    <span className="text-subtle">(opsional)</span>
                  </span>
                  <textarea
                    className={inputStyle}
                    rows={4}
                    maxLength={2000}
                    placeholder="Contoh: pertahankan istilah teknis dan fokus pada Bab 2."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block min-w-0 space-y-2 text-sm font-medium">
                    <span>Bahasa dokumen</span>
                    <Select
                      value={language}
                      onValueChange={(v) => setLanguage(v as "id" | "en")}
                    >
                      <SelectTrigger className={inputStyle}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="id">Indonesia</SelectItem>
                        <SelectItem value="en">Inggris</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                  <label className="block min-w-0 space-y-2 text-sm font-medium">
                    <span>
                      Bidang <span className="text-subtle">(opsional)</span>
                    </span>
                    <input
                      className={inputStyle}
                      maxLength={120}
                      placeholder="Contoh: Ekonomi, Kedokteran"
                      value={field}
                      onChange={(e) => setField(e.target.value)}
                    />
                  </label>
                </div>
              </Section>
              <Section number={4} title="Ke mana hasilnya dikirim?">
                <p className="mb-4 text-sm leading-6 text-subtle">
                  Hasil parafrase akan dikirimkan melalui WhatsApp kamu.
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block min-w-0 space-y-2 text-sm font-medium">
                    <span>Nama lengkap</span>
                    <input
                      className={inputStyle}
                      required
                      maxLength={100}
                      autoComplete="name"
                      placeholder="Nama lengkap"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label className="block min-w-0 space-y-2 text-sm font-medium">
                    <span>Nomor WhatsApp</span>
                    <input
                      className={inputStyle}
                      required
                      type="tel"
                      autoComplete="tel"
                      placeholder="Contoh: 081234567890"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </label>
                </div>
              </Section>
              <Section number={5} title="Pilih waktu pengerjaan">
                <div className="grid gap-3 sm:grid-cols-3">
                  {turnaroundOptions.map((option) => (
                    <label
                      key={option.id}
                      className={`min-w-0 cursor-pointer rounded-xl border p-4 transition-colors focus-within:ring-3 focus-within:ring-primary/15 ${turnaround === option.id ? "border-primary/50 bg-primary/5" : "border-line hover:border-primary/40"}`}
                    >
                      <input
                        className="mb-3 size-4 accent-primary"
                        type="radio"
                        name={`${id}-time`}
                        checked={turnaround === option.id}
                        onChange={() => setTurnaround(option.id)}
                      />
                      <span className="block text-sm font-semibold text-plum-900">
                        {option.label}
                      </span>
                      <span className="mt-2 block text-sm text-subtle">
                        {option.duration}
                        {rates.multipliers[option.id] > 1 &&
                          ` · +${Math.round((rates.multipliers[option.id] - 1) * 100)}%`}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="mt-4 text-xs leading-5 text-subtle">
                  Estimasi dihitung setelah pembayaran terverifikasi dan dokumen
                  lengkap.
                </p>
              </Section>
            </fieldset>
          </form>
          <aside className="flex min-w-0 flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-[0_8px_32px_-12px_rgba(60,27,44,0.12)] sm:p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold text-plum-900">
              Ringkasan pesanan
            </h2>
            <div className="rounded-xl bg-surface p-4">
              <p className="text-sm font-semibold">{selectedService.label}</p>
              <p className="mt-2 text-xs leading-5 wrap-anywhere text-subtle">
                {document?.name ?? "Belum ada dokumen"}
              </p>
              {wordCount && (
                <p className="mt-1 text-xs text-subtle">
                  {wordCount.toLocaleString("id-ID")} kata
                </p>
              )}
            </div>
            <div className="flex items-start gap-3 text-sm">
              <Clock3 className="size-4 shrink-0 text-primary" />
              <p>
                {selectedTime.label}
                <span className="mt-1 block text-subtle">
                  {selectedTime.duration}
                </span>
              </p>
            </div>
            {price && <PriceBreakdown price={price} />}
            <div
              aria-live="polite"
              className="flex justify-between gap-3 border-t border-line pt-5"
            >
              <span className="text-sm font-semibold">Total pratinjau</span>
              <strong className="shrink-0 text-xl text-plum-900">
                {price ? rupiah(price.total) : "—"}
              </strong>
            </div>
            {!price && (
              <p className="text-xs leading-5 text-subtle">
                Pilih DOCX dan isi skor serta target yang valid untuk melihat
                harga.
              </p>
            )}
            {error && (
              <p role="alert" className="text-sm leading-6 text-red-600">
                {error}
              </p>
            )}
            {captcha.required && !hasUploadToken && (
              <Turnstile {...captcha.widget} />
            )}
            <Button
              type="submit"
              form={id}
              disabled={
                busy ||
                (!hasUploadToken && !captcha.ready) ||
                counting ||
                !price
              }
              className="h-12 w-full gap-2 rounded-full"
            >
              {busy
                ? "Membuat pesanan…"
                : counting
                  ? "Menghitung kata…"
                  : "Lanjut ke pembayaran"}
              {!busy && !counting && (
                <ArrowRight className="size-4" aria-hidden />
              )}
            </Button>
            <div className="flex gap-3 rounded-xl border border-primary/15 bg-primary/5 p-4 text-xs leading-5 text-subtle">
              <MessageCircle
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden
              />
              <p>
                Kalau sudah selesai, hasilnya akan langsung dikirim ke WhatsApp
                kamu!
              </p>
            </div>
          </aside>
        </div>
      </article>
    </>
  )
}
