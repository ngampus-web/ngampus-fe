"use client"
import { notify } from "@/lib/toast"
import { errorMessage } from "@/lib/errors"

import QRCode from "qrcode"
import { useCallback, useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import type { PaymentSession } from "@/types/api"

import { apiGateway } from "../services/api-gateway"
import { QrisPaymentCard } from "./qris-payment-card"

/** Creates/loads the QRIS session for a live order and renders its QR. */
export function QrisPanel({
  code,
  remaining,
  onChanged,
}: {
  code: string
  remaining: string
  /** Called after a dev simulation so the page refreshes immediately. */
  onChanged: () => void
}) {
  const [session, setSession] = useState<PaymentSession | null>(null)
  const [qr, setQr] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [simulating, setSimulating] = useState(false)

  const load = useCallback(
    async (manual = false) => {
      setLoading(true)
      setError("")
      try {
        const s = await apiGateway.startPayment(code)
        setSession(s)
        onChanged()
        setQr(
          s.qrString
            ? await QRCode.toDataURL(s.qrString, { margin: 1, width: 280 })
            : ""
        )
        if (manual) notify.success("Kode pembayaran berhasil dimuat.")
      } catch (e) {
        setError(errorMessage(e, "QRIS belum dapat dibuat. Silakan coba lagi."))
        if (manual)
          notify.error(e, "QRIS belum dapat dibuat. Silakan coba lagi.")
      } finally {
        setLoading(false)
      }
    },
    [code, onChanged]
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start loading the session on mount
    void load()
  }, [load])

  async function simulate(result: "paid" | "failed") {
    setSimulating(true)
    try {
      await apiGateway.simulate(code, result)
      onChanged()
    } catch (e) {
      setError(notify.error(e, "Simulasi gagal."))
    } finally {
      setSimulating(false)
    }
  }

  return (
    <QrisPaymentCard
      code={code}
      qr={qr}
      amount={session?.amount ?? null}
      remaining={remaining}
      loading={loading}
      error={error}
      paymentUrl={session?.paymentUrl}
      onRetry={() => void load(true)}
    >
      {!loading && !error && (
        <>
          {session?.reference?.startsWith("LOCAL-") && (
            <div className="flex w-full flex-col gap-2 border-t border-dashed border-line pt-4">
              <p className="text-xs font-semibold text-subtle">
                MODE PENGEMBANGAN (QR ini tidak bisa dibayar)
              </p>
              <Button
                size="pill"
                disabled={simulating}
                onClick={() => void simulate("paid")}
              >
                Simulasikan pembayaran berhasil
              </Button>
              <Button
                variant="outline"
                size="pill"
                disabled={simulating}
                onClick={() => void simulate("failed")}
              >
                Simulasikan pembayaran gagal
              </Button>
            </div>
          )}
        </>
      )}
    </QrisPaymentCard>
  )
}
