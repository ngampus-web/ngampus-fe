"use client"

import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Pause,
  Play,
  Quote,
  ThumbsUp,
} from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { testimonials } from "@/features/home/data/home"
import type { ContentTestimonial } from "@/lib/api/endpoints/content"
import { initials } from "@/lib/api/fallback"
import { cn } from "@/lib/utils"

const scrollInterval = 4500
const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

function TestimonialCard({ item }: { item: ContentTestimonial }) {
  const quoteId = useId()
  const quoteRef = useRef<HTMLQuoteElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)

  useEffect(() => {
    const quote = quoteRef.current
    if (!quote || expanded) return
    const observer = new ResizeObserver(() => {
      setCanExpand(quote.scrollHeight > quote.clientHeight + 1)
    })
    observer.observe(quote)
    return () => observer.disconnect()
  }, [expanded, item.quote])

  return (
    <article className="flex h-full min-h-[340px] flex-col rounded-2xl bg-white p-4 sm:p-6">
      <Quote
        className="mb-5 size-8 rotate-180 fill-primary text-primary"
        strokeWidth={0}
        aria-hidden
      />
      <blockquote
        id={quoteId}
        ref={quoteRef}
        className={cn(
          "text-base leading-7 text-plum-900",
          !expanded && "line-clamp-4"
        )}
      >
        {item.quote}
      </blockquote>
      {canExpand && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={quoteId}
          onClick={() => setExpanded((current) => !current)}
          className="mt-1 inline-flex w-fit items-center gap-1 rounded-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {expanded ? "Tampilkan Lebih Sedikit" : "Baca Selengkapnya"}
          <ChevronDown
            className={cn("size-4", expanded && "rotate-180")}
            aria-hidden
          />
        </button>
      )}
      <div className="mt-auto flex items-start gap-4 pt-8">
        <span
          className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-lg font-semibold text-primary"
          aria-hidden
        >
          {initials(item.name)}
        </span>
        <div className="min-w-0">
          <p className="font-semibold tracking-[-0.02em] text-plum-900">
            {item.name}
          </p>
          <p className="mt-1 text-sm leading-6 text-subtle">
            {item.institution}
          </p>
        </div>
      </div>
    </article>
  )
}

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
  const [visibleCards, setVisibleCards] = useState(1)
  const [activeIndex, setActiveIndex] = useState(0)
  const pageCount = Math.max(1, items.length - visibleCards + 1)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const observer = new ResizeObserver(() => {
      const first = track.firstElementChild
      if (!first) return
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0
      const step = first.getBoundingClientRect().width + gap
      setVisibleCards(Math.max(1, Math.round((track.clientWidth + gap) / step)))
      setActiveIndex(Math.round(track.scrollLeft / step))
    })
    observer.observe(track)
    return () => observer.disconnect()
  }, [items.length])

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
        performance.now() - lastInteraction.current >= scrollInterval
      ) {
        moveTestimonials(track, 1)
      }
    }, scrollInterval)

    return () => {
      observer.disconnect()
      window.clearInterval(timer)
    }
  }, [items.length, paused])

  function noteInteraction(event: { timeStamp: number }) {
    lastInteraction.current = event.timeStamp
  }

  function navigate(direction: -1 | 1, event: { timeStamp: number }) {
    noteInteraction(event)
    if (trackRef.current) moveTestimonials(trackRef.current, direction)
  }

  function updateActiveIndex() {
    const track = trackRef.current
    const first = track?.firstElementChild
    if (!track || !first) return
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0
    const step = first.getBoundingClientRect().width + gap
    setActiveIndex(Math.round(track.scrollLeft / step))
  }

  function goToTestimonial(index: number, event: { timeStamp: number }) {
    noteInteraction(event)
    const track = trackRef.current
    const card = track?.children[index]
    if (!track || !card) return
    track.scrollTo({
      left:
        track.scrollLeft +
        card.getBoundingClientRect().left -
        track.getBoundingClientRect().left,
      behavior: window.matchMedia(reducedMotionQuery).matches
        ? "auto"
        : "smooth",
    })
  }

  if (items.length === 0) return null

  return (
    <section
      id="testimoni"
      className="mx-auto w-full max-w-[1320px] scroll-mt-20 px-5 py-16 lg:py-20"
    >
      <div className="flex flex-col items-center gap-8 rounded-[28px] bg-surface-lilac px-4 py-10 text-plum-900 sm:gap-10 sm:px-8 sm:py-12 lg:px-14 lg:py-14">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex items-center justify-center gap-3 sm:gap-5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-white sm:size-10"
              aria-hidden
            >
              <ThumbsUp className="size-4 sm:size-5" />
            </span>
            <h2 className="text-[clamp(1.75rem,4vw,3rem)] leading-tight font-semibold tracking-[-0.04em]">
              {title}
            </h2>
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-full bg-plum-700 text-white sm:size-10"
              aria-hidden
            >
              <Heart className="size-4 fill-current sm:size-5" />
            </span>
          </div>
          <p className="max-w-2xl text-base leading-relaxed text-subtle sm:text-lg">
            Cerita mahasiswa yang sudah memakai Ngampus untuk kebutuhan
            kuliahnya.
          </p>
        </div>
        <div
          ref={trackRef}
          role="region"
          aria-label="Daftar testimoni"
          tabIndex={items.length > 1 ? 0 : undefined}
          onPointerDown={noteInteraction}
          onWheel={noteInteraction}
          onScroll={updateActiveIndex}
          className="flex w-full min-w-0 snap-x snap-mandatory [scrollbar-width:none] gap-6 overflow-x-auto p-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          {items.map((item) => (
            <div
              key={item.id}
              className="min-w-0 shrink-0 basis-full snap-start only:basis-full md:basis-[calc((100%-1.5rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
            >
              <TestimonialCard item={item} />
            </div>
          ))}
        </div>
        {items.length > 1 && (
          <div className="flex max-w-full flex-wrap items-center justify-center gap-3">
            <Button
              size="icon-lg"
              className="rounded-full"
              aria-label="Testimoni sebelumnya"
              disabled={pageCount === 1}
              onClick={(event) => navigate(-1, event)}
            >
              <ChevronLeft />
            </Button>
            <div
              className="flex max-w-[min(55vw,400px)] items-center gap-2 overflow-x-auto py-2"
              aria-label="Pilih testimoni"
            >
              {Array.from({ length: pageCount }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Tampilkan testimoni ${index + 1}`}
                  aria-current={activeIndex === index ? "true" : undefined}
                  onClick={(event) => goToTestimonial(index, event)}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span
                    className={cn(
                      "h-2.5 rounded-full transition-all",
                      activeIndex === index
                        ? "w-6 bg-primary"
                        : "w-2.5 bg-plum-900/15"
                    )}
                  />
                </button>
              ))}
            </div>
            <Button
              size="icon-lg"
              className="rounded-full"
              aria-label="Testimoni berikutnya"
              disabled={pageCount === 1}
              onClick={(event) => navigate(1, event)}
            >
              <ChevronRight />
            </Button>
            {pageCount > 1 && (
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
            )}
          </div>
        )}
      </div>
    </section>
  )
}
