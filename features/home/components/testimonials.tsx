"use client"

import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { SectionHeading } from "@/components/shared/section-heading"
import { Button } from "@/components/ui/button"
import { testimonials } from "@/features/home/data/home"
import type { ContentTestimonial } from "@/lib/api/endpoints/content"
import { initials } from "@/lib/api/fallback"
import { cn } from "@/lib/utils"

const scrollInterval = 4500
const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function moveTestimonials(track: HTMLDivElement, direction: -1 | 1) {
  const [first, second] = Array.from(track.children).slice(0, 2)
  const end = track.scrollWidth - track.clientWidth
  if (!first || !second || end <= 1) return

  const step =
    second.getBoundingClientRect().left - first.getBoundingClientRect().left
  let left = track.scrollLeft + direction * step
  if (direction === 1 && track.scrollLeft >= end - 1) left = 0
  if (direction === -1 && track.scrollLeft <= 1) left = end

  track.scrollTo({
    left,
    behavior: window.matchMedia(reducedMotionQuery).matches ? "auto" : "smooth",
  })
}

export function Testimonials({
  items,
  title = testimonials.title,
}: {
  items: ContentTestimonial[]
  title?: string
}) {
  const trackRef = useRef<HTMLDivElement>(null)
  const lastInteraction = useRef(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const track = trackRef.current
    if (!track || paused || items.length < 2) return

    let visible = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { threshold: 0.35 }
    )
    observer.observe(track)

    const reducedMotion = window.matchMedia(reducedMotionQuery)
    const hover = window.matchMedia("(hover: hover)")
    const timer = window.setInterval(() => {
      if (
        visible &&
        !document.hidden &&
        !reducedMotion.matches &&
        !(hover.matches && track.matches(":hover")) &&
        !track.matches(":focus-within") &&
        Date.now() - lastInteraction.current >= scrollInterval
      ) {
        moveTestimonials(track, 1)
      }
    }, scrollInterval)

    return () => {
      observer.disconnect()
      window.clearInterval(timer)
    }
  }, [items.length, paused])

  function noteInteraction() {
    lastInteraction.current = Date.now()
  }

  function navigate(direction: -1 | 1) {
    noteInteraction()
    if (trackRef.current) moveTestimonials(trackRef.current, direction)
  }

  return (
    <section
      id="testimoni"
      className="mx-auto w-full max-w-[1320px] scroll-mt-20 px-5"
    >
      <div className="flex flex-col gap-7 rounded-[28px] bg-surface-lilac px-4 py-10 text-plum-900 sm:gap-9 sm:px-8 sm:py-12 lg:px-14 lg:py-14">
        <SectionHeading
          title={title}
          align="center"
          className="[&_h2]:text-[clamp(1.75rem,4vw,3rem)] [&_h2]:font-semibold [&_h2]:tracking-[-0.04em]"
        />
        <div
          ref={trackRef}
          role="region"
          aria-label="Daftar testimoni"
          tabIndex={items.length > 1 ? 0 : undefined}
          onPointerDown={noteInteraction}
          onWheel={noteInteraction}
          className="flex min-w-0 snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {items.map((item) => (
            <article
              key={item.id}
              className="flex min-h-[248px] shrink-0 basis-full snap-start flex-col gap-5 rounded-2xl border border-plum-900/5 bg-white p-5 only:basis-full sm:p-7 lg:basis-[calc((100%-1rem)/2)]"
            >
              <div
                className="flex gap-1"
                role="img"
                aria-label={`${item.rating} dari 5`}
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <Star
                    key={index}
                    className={cn(
                      "size-5",
                      index < item.rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-line-strong"
                    )}
                    aria-hidden
                  />
                ))}
              </div>
              <blockquote className="text-base leading-relaxed text-plum-700 md:text-lg">
                {item.quote}
              </blockquote>
              <div className="mt-auto flex items-center gap-3">
                <span
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white"
                  aria-hidden
                >
                  {initials(item.name)}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold tracking-[-0.02em]">
                    {item.name}
                  </p>
                  <p className="text-sm text-plum-700">{item.institution}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
        {items.length > 1 && (
          <div
            className={cn(
              "flex items-center justify-center gap-2",
              items.length === 2 && "lg:hidden"
            )}
          >
            <Button
              variant="outline"
              size="icon-lg"
              className="rounded-full"
              aria-label="Testimoni sebelumnya"
              onClick={() => navigate(-1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              className="rounded-full motion-reduce:hidden"
              aria-label={
                paused ? "Lanjutkan gulir otomatis" : "Jeda gulir otomatis"
              }
              onClick={() => setPaused((current) => !current)}
            >
              {paused ? <Play /> : <Pause />}
            </Button>
            <Button
              variant="outline"
              size="icon-lg"
              className="rounded-full"
              aria-label="Testimoni berikutnya"
              onClick={() => navigate(1)}
            >
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}
