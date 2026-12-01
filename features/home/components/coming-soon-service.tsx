"use client"

import { Dialog } from "radix-ui"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"

export function ComingSoonService({
  title,
  className,
  children,
}: {
  title: string
  className: string
  children: ReactNode
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger type="button" className={className}>
        {children}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 rounded-3xl bg-white p-7 text-center text-plum-900 shadow-xl">
          <Dialog.Title className="text-2xl font-semibold">
            Coming Soon
          </Dialog.Title>
          <Dialog.Description className="text-sm leading-relaxed text-plum-700">
            {title} segera hadir di Ngampus.
          </Dialog.Description>
          <Dialog.Close asChild>
            <Button size="pill">Tutup</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
