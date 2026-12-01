"use client"
import { notify } from "@/lib/toast"
import { useRouter } from "next/navigation"
import type { OrderDraft } from "../types"
import { apiGateway } from "../services/api-gateway"
import { previewGateway } from "../services/preview-gateway"

/**
 * Login is optional: guests check out too and open the order with its token.
 * Marketplace, paraphrase and Cek AI orders are created on the API (priced on
 * the server), including Plagiarisme.
 */
export function useCheckoutPayment() {
  const router = useRouter()
  return async (draft: OrderDraft) => {
    const order =
      draft.details.kind === "marketplace" && draft.details.offerId
        ? await apiGateway.createMarketplaceOrder(draft)
        : draft.details.kind === "paraphrase" && draft.details.sourceFileId
          ? await apiGateway.createParaphraseOrder(draft)
          : draft.details.kind === "document" && draft.details.fileId
            ? ["plagiarisme", "turnitin"].includes(draft.details.slug)
              ? await apiGateway.createTurnitinOrder(draft)
              : await apiGateway.createAiCheckOrder(draft)
            : await previewGateway.createOrder(draft)
    notify.success("Pesanan berhasil dibuat.")
    // Live orders go straight to the QR: the countdown is already running.
    router.push(
      order.mode === "live"
        ? `/pembayaran/${order.id}/qris`
        : `/pembayaran/${order.id}`
    )
  }
}
