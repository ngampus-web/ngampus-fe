import { type CreatedOrder, ordersApi } from "@/lib/api/endpoints/orders"
import { paymentApi } from "@/lib/api/endpoints/payment"
import { orderTokens } from "@/lib/orders/order-tokens"
import { RequestError, UserFacingError } from "@/lib/errors"
import type { OrderDetail, PaymentSession, ResultFile } from "@/types/api"

import { filesApi } from "@/lib/api/endpoints/files"
import { paraphraseServices } from "@/features/paraphrase/options"
import { getPlagiarismService } from "@/features/plagiarism/data/plagiarism"
import { documentMime } from "@/features/plagiarism/services/document-file"
import type { ParaphraseDetails } from "@/features/paraphrase/types"

import { validateMarketplaceEmail } from "./order-rules"
import type { OrderDraft, PaymentDetails, PaymentOrder } from "../types"

/** API order codes, e.g. `MKT-7K2M9QXA` (preview ids start with `NGP-`). */
export const isOrderCode = (id: string) => /^[A-Z]{3}-[0-9A-Z]{8}$/.test(id)

function paraphraseDetails(
  o: OrderDetail,
  d: Extract<OrderDetail["details"], { kind: "paraphrase" }>
): ParaphraseDetails {
  return {
    kind: "paraphrase",
    slug: "parafrase-manual",
    title: paraphraseServices.find((s) => s.id === d.service)?.label ?? o.title,
    fileName: d.fileName,
    fileSize: o.fileSizeBytes ?? 0,
    wordCount: d.wordCount,
    service: d.service,
    reports: d.reports.map((r) => ({
      type: r.type,
      file: { name: r.fileName, size: r.fileSizeBytes },
      initialScore: r.initialScore,
      targetScore: r.targetScore,
    })),
    notes: d.notes ?? "",
    language: d.language,
    field: d.field ?? "",
    customerName: o.customerName,
    turnaround: d.turnaround,
    schedule: {
      paidAt: o.paidAt,
      deadlineAt: d.deadlineAt,
      startedAt: d.startedAt,
    },
    hasResult: d.hasResult,
    hasResultReport: d.hasResultReport,
    hasResultAiReport: d.hasResultAiReport ?? false,
  }
}

function documentDetails(
  o: OrderDetail,
  d: Extract<OrderDetail["details"], { kind: "turnitin" | "ai_check" }>
): PaymentDetails {
  const slug = d.kind === "turnitin" ? "plagiarisme" : "cek-ai"
  return {
    kind: "document",
    slug,
    title: getPlagiarismService(slug)?.title ?? o.title,
    fileName: d.fileName,
    fileSize: d.fileSizeBytes,
    filters: d.filters,
    wordCount: d.wordCount,
    score: d.resultScore,
    hasResult: d.hasResult,
    hasReceipt: d.hasReceipt,
    failReason: d.failReason,
    retriesLeft: d.retriesLeft,
    resultExpiresAt: d.resultExpiresAt,
  }
}

/** API order → the shape the payment pages already render. */
function fromApi(o: OrderDetail): PaymentOrder {
  let details: PaymentDetails
  if (o.details.kind === "paraphrase") {
    details = paraphraseDetails(o, o.details)
  } else if (o.details.kind === "turnitin" || o.details.kind === "ai_check") {
    details = documentDetails(o, o.details)
  } else {
    const d = o.details.kind === "marketplace" ? o.details : null
    details = {
      kind: "marketplace",
      slug: d?.productSlug ?? "",
      title: d?.productName ?? o.title,
      plan: d?.planName ?? "",
      duration: d?.durationLabel ?? "",
      warranty: d?.warrantyLabel,
      accountType: d?.accountType ?? undefined,
      customerName: o.customerName,
      customerEmail: o.customerEmail ?? undefined,
      delivery: d?.delivery ?? null,
    }
  }
  return {
    id: o.code,
    mode: "live",
    ownership: o.ownership,
    phone: o.whatsapp,
    amount: o.total,
    status: o.status === "refunded" ? "completed" : o.status,
    paymentConfirmed:
      !!o.paidAt &&
      (o.status === "processing" ||
        o.status === "completed" ||
        o.status === "failed"),
    createdAt: o.createdAt,
    expiresAt: o.expiresAt,
    updatedAt: o.completedAt ?? o.paidAt ?? o.createdAt,
    details,
  }
}

const fail = (message: string): never => {
  throw new UserFacingError(message)
}

/** Keeps the order openable from this browser without login. */
function remember(o: CreatedOrder): PaymentOrder {
  orderTokens.save(o.code, o.accessToken)
  return fromApi(o)
}

export const apiGateway = {
  /** Server prices the order from `offerId`; the draft amount is ignored. */
  async createMarketplaceOrder(draft: OrderDraft): Promise<PaymentOrder> {
    const d = draft.details
    if (d.kind !== "marketplace" || !d.offerId)
      return fail("Pilih paket terlebih dahulu.")
    const customerEmail = validateMarketplaceEmail(d.customerEmail)
    const res = await ordersApi.createMarketplace({
      turnstileToken: draft.turnstileToken,
      offerId: d.offerId,
      customerEmail,
      whatsapp: draft.phone,
      promoCode: draft.promoCode,
    })
    if (!res.success)
      throw new RequestError(
        res.error,
        "Status pembuatan pesanan belum bisa dipastikan. Periksa riwayat pesanan sebelum mencoba lagi."
      )
    return remember(res.data)
  },

  /** Files are uploaded first; the server recounts words and prices the order. */
  async createParaphraseOrder(draft: OrderDraft): Promise<PaymentOrder> {
    const d = draft.details
    if (
      d.kind !== "paraphrase" ||
      !d.sourceFileId ||
      d.reports.some((r) => !r.fileId)
    )
      return fail("Unggah dokumen dan laporan terlebih dahulu.")
    const res = await ordersApi.createParaphrase(
      {
        service: d.service,
        sourceFileId: d.sourceFileId,
        reports: d.reports.map((r) => ({
          type: r.type,
          fileId: r.fileId!,
          initialScore: r.initialScore,
          targetScore: r.targetScore,
        })),
        language: d.language,
        field: d.field || undefined,
        notes: d.notes || undefined,
        turnaround: d.turnaround,
        customerName: d.customerName,
        whatsapp: draft.phone,
      },
      draft.uploadToken
    )
    if (!res.success)
      throw new RequestError(
        res.error,
        "Status pembuatan pesanan belum bisa dipastikan. Periksa riwayat pesanan sebelum mencoba lagi."
      )
    return remember(res.data)
  },

  /** The file is uploaded first; the server counts words and prices the order. */
  async createTurnitinOrder(draft: OrderDraft): Promise<PaymentOrder> {
    const d = draft.details
    if (
      d.kind !== "document" ||
      !["plagiarisme", "turnitin"].includes(d.slug) ||
      !d.fileId
    )
      return fail("Unggah dokumen PDF terlebih dahulu.")
    const res = await ordersApi.createTurnitin(
      {
        documentTitle:
          d.fileName.replace(/\.[^.]+$/, "").slice(0, 200) || d.fileName,
        fileId: d.fileId,
        whatsapp: draft.phone,
        promoCode: draft.promoCode,
        excludeQuotes: d.excludeQuotes,
        excludeBibliography: d.excludeBibliography,
        excludeSmallMatches: d.excludeSmallMatches,
        excludeMatchesWords: d.excludeMatchesWords,
      },
      draft.uploadToken
    )
    if (!res.success)
      throw new RequestError(
        res.error,
        "Pesanan belum dapat dibuat. Periksa kembali data pesanan."
      )
    return remember(res.data)
  },

  async createAiCheckOrder(draft: OrderDraft): Promise<PaymentOrder> {
    const d = draft.details
    if (d.kind !== "document" || d.slug !== "cek-ai" || !d.fileId)
      return fail("Unggah dokumen terlebih dahulu.")
    const res = await ordersApi.createAiCheck(
      {
        documentTitle:
          d.fileName.replace(/\.[^.]+$/, "").slice(0, 200) || d.fileName,
        fileId: d.fileId,
        whatsapp: draft.phone,
        promoCode: draft.promoCode,
      },
      draft.uploadToken
    )
    if (!res.success)
      throw new RequestError(
        res.error,
        "Status pembuatan pesanan belum bisa dipastikan. Periksa riwayat pesanan sebelum mencoba lagi."
      )
    return remember(res.data)
  },

  async resubmit(
    code: string,
    file: File,
    turnstileToken?: string
  ): Promise<PaymentOrder> {
    const up = await filesApi.upload(
      file,
      "doc_check_source",
      documentMime(file),
      undefined,
      turnstileToken
    )
    if (!up.success) return fail(up.error.message)
    const res = await ordersApi.resubmit(code, up.data.id, up.data.uploadToken)
    if (!res.success) throw new RequestError(res.error)
    return fromApi(res.data)
  },

  /** Resolves with the time the next resend becomes available. */
  async resendDelivery(code: string): Promise<string> {
    const res = await ordersApi.resendDelivery(code)
    if (!res.success) throw new RequestError(res.error)
    return res.data.retryAt
  },

  async resultUrl(
    code: string,
    file: ResultFile = "document"
  ): Promise<string> {
    const res = await ordersApi.result(code, file)
    if (!res.success) throw new RequestError(res.error)
    return res.data.url
  },

  /** null when missing or owned by someone else. */
  async getOrder(code: string): Promise<PaymentOrder | null> {
    const res = await ordersApi.get(code)
    if (res.success) return fromApi(res.data)
    if (res.error.status === 404) return null
    throw new RequestError(res.error)
  },

  async startPayment(code: string): Promise<PaymentSession> {
    const res = await paymentApi.createPayment(code)
    if (!res.success && res.error.code === "UPSTREAM_ERROR")
      throw new UserFacingError(
        "Pembayaran belum dapat dipastikan. Tunggu konfirmasi dan jangan melakukan pembayaran ulang."
      )
    if (!res.success) throw new RequestError(res.error)
    return res.data
  },

  async simulate(code: string, result: "paid" | "failed") {
    const res = await ordersApi.simulatePayment(code, result)
    if (!res.success) throw new RequestError(res.error)
  },

  async cancel(code: string): Promise<PaymentOrder> {
    const res = await ordersApi.cancel(code)
    if (!res.success) throw new RequestError(res.error)
    return fromApi(res.data)
  },
}
