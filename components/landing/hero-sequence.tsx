'use client'

import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import framesMeta from '@/lib/frames-meta.json'

gsap.registerPlugin(ScrollTrigger)

const TOTAL_FRAMES = framesMeta.count
const WALL_COLORS = framesMeta.wallColors
const FOCAL_CENTERS = framesMeta.focalCenters

function frameUrl(index: number, tier: 'desktop' | 'mobile'): string {
  const num = String(index + 1).padStart(4, '0')
  return `/frames/${tier}/frame_${num}.webp`
}

function buildPriorityOrder(total: number): number[] {
  const seen = new Set<number>([0])
  const order: number[] = []
  // Sparse keyframes first for immediate scrubbing coverage, then fill in
  for (const step of [12, 4, 1]) {
    for (let i = 0; i < total; i += step) {
      if (!seen.has(i)) {
        seen.add(i)
        order.push(i)
      }
    }
  }
  if (!seen.has(total - 1)) {
    order.unshift(total - 1)
  }
  return order
}

export function HeroSequence() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const beat1Ref = useRef<HTMLDivElement>(null)
  const beat2Ref = useRef<HTMLDivElement>(null)
  const beat3Ref = useRef<HTMLDivElement>(null)

  const [loadPct, setLoadPct] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)

    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas) return

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let isDisposed = false
    let tier: 'desktop' | 'mobile' = window.innerWidth < 768 ? 'mobile' : 'desktop'
    const frames: Array<HTMLImageElement | null> = new Array(TOTAL_FRAMES).fill(null)
    let loadedCount = 0
    let targetIndex = mq.matches ? TOTAL_FRAMES - 1 : 0
    let drawnIndex = -1
    let rafId: number | null = null
    let lastWidth = 0
    let lastHeight = 0

    const findNearestLoaded = (idx: number): { img: HTMLImageElement; index: number } | null => {
      const exact = frames[idx]
      if (exact && exact.complete && exact.naturalWidth > 0) {
        return { img: exact, index: idx }
      }
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const down = idx - offset
        if (down >= 0) {
          const img = frames[down]
          if (img && img.complete && img.naturalWidth > 0) return { img, index: down }
        }
        const up = idx + offset
        if (up < TOTAL_FRAMES) {
          const img = frames[up]
          if (img && img.complete && img.naturalWidth > 0) return { img, index: up }
        }
      }
      return null
    }

    const renderFrame = (force = false) => {
      rafId = null
      if (isDisposed) return

      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      if (cw === 0 || ch === 0) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const pixelW = Math.round(cw * dpr)
      const pixelH = Math.round(ch * dpr)

      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW
        canvas.height = pixelH
        force = true
      }

      if (!force && drawnIndex === targetIndex) return

      const found = findNearestLoaded(targetIndex)
      if (!found) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = WALL_COLORS[targetIndex] ?? '#E85B32'
        ctx.fillRect(0, 0, cw, ch)
        return
      }

      const { img, index: resolvedIdx } = found
      drawnIndex = resolvedIdx

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const isPortrait = ch > cw
      const iw = img.naturalWidth
      const ih = img.naturalHeight
      const wallColor = WALL_COLORS[resolvedIdx] ?? '#E85B32'

      // On portrait mobile/tablet, scale so the middle 50% of frame width fills screen
      const scale = isPortrait ? cw / (iw * 0.5) : Math.max(cw / iw, ch / ih)
      const drawW = iw * scale
      const drawH = ih * scale

      // Keep boy and cat centered within viewport across every frame
      const focalX = FOCAL_CENTERS[resolvedIdx] ?? 0.45
      const rawDx = cw / 2 - focalX * drawW
      const dx = Math.min(0, Math.max(cw - drawW, rawDx))
      const dy = ch - drawH

      if (dy > 0) {
        ctx.fillStyle = wallColor
        ctx.fillRect(0, 0, cw, Math.ceil(dy) + 2)
      }

      ctx.drawImage(img, dx, dy, drawW, drawH)
    }

    const requestDraw = (force = false) => {
      if (force) drawnIndex = -1
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => renderFrame(force))
      }
    }

    const loadSingleFrame = (idx: number, currentTier: 'desktop' | 'mobile'): Promise<void> => {
      return new Promise((resolve) => {
        if (isDisposed) {
          resolve()
          return
        }
        const img = new Image()
        img.decoding = 'async'
        img.onload = () => {
          if (isDisposed) {
            resolve()
            return
          }
          const wasMissing = !frames[idx]
          frames[idx] = img
          if (wasMissing) {
            loadedCount += 1
            setLoadPct(Math.min(100, Math.round((loadedCount / TOTAL_FRAMES) * 100)))
          }
          if (idx === targetIndex || drawnIndex === -1) {
            requestDraw(true)
          }
          resolve()
        }
        img.onerror = () => resolve()
        img.src = frameUrl(idx, currentTier)
      })
    }

    const startPreload = async (currentTier: 'desktop' | 'mobile') => {
      if (mq.matches) {
        // Reduced motion: only load final static frame
        await loadSingleFrame(TOTAL_FRAMES - 1, currentTier)
        setLoadPct(100)
        return
      }

      // Immediately load frame 0
      await loadSingleFrame(0, currentTier)

      const queue = buildPriorityOrder(TOTAL_FRAMES)
      const workers = Array.from({ length: 6 }, async () => {
        while (queue.length > 0 && !isDisposed) {
          const nextIdx = queue.shift()
          if (nextIdx !== undefined) {
            await loadSingleFrame(nextIdx, currentTier)
          }
        }
      })
      await Promise.all(workers)
    }

    startPreload(tier)

    const handleResize = () => {
      const cw = canvas.clientWidth
      const ch = canvas.clientHeight
      if (cw === lastWidth && ch === lastHeight) return
      lastWidth = cw
      lastHeight = ch
      const nextTier: 'desktop' | 'mobile' = window.innerWidth < 768 ? 'mobile' : 'desktop'
      if (nextTier !== tier) {
        tier = nextTier
        if (!mq.matches && tier === 'desktop') {
          // Upgrade cached frames to crisp desktop resolution if resized up
          const upgradeQueue = buildPriorityOrder(TOTAL_FRAMES)
          upgradeQueue.unshift(0)
          void (async () => {
            for (const i of upgradeQueue) {
              if (isDisposed || tier !== 'desktop') break
              await new Promise<void>((res) => {
                const img = new Image()
                img.decoding = 'async'
                img.onload = () => {
                  if (!isDisposed && tier === 'desktop') {
                    frames[i] = img
                    if (i === targetIndex) requestDraw(true)
                  }
                  res()
                }
                img.onerror = () => res()
                img.src = frameUrl(i, 'desktop')
              })
            }
          })()
        }
      }
      requestDraw(true)
      ScrollTrigger.refresh()
    }

    const ro = new ResizeObserver(handleResize)
    ro.observe(section)
    window.addEventListener('orientationchange', handleResize)

    let ctxGsap: gsap.Context | null = null

    if (!mq.matches) {
      ctxGsap = gsap.context(() => {
        const beats = [beat1Ref.current, beat2Ref.current, beat3Ref.current]
        gsap.set(beat1Ref.current, { opacity: 1, y: 0 })
        gsap.set(beat2Ref.current, { opacity: 0, y: 24 })
        gsap.set(beat3Ref.current, { opacity: 0, y: 24 })

        const updateBeats = (p: number) => {
          // Beat 1: 0.00 -> 0.32
          const b1Alpha = p < 0.24 ? 1 : Math.max(0, 1 - (p - 0.24) / 0.09)
          const b1Y = p < 0.24 ? 0 : Math.min(20, ((p - 0.24) / 0.09) * 20)

          // Beat 2: 0.30 -> 0.65
          let b2Alpha = 0
          let b2Y = 20
          if (p >= 0.3 && p <= 0.66) {
            if (p < 0.38) {
              const t = (p - 0.3) / 0.08
              b2Alpha = t
              b2Y = (1 - t) * 20
            } else if (p <= 0.57) {
              b2Alpha = 1
              b2Y = 0
            } else {
              const t = (p - 0.57) / 0.09
              b2Alpha = Math.max(0, 1 - t)
              b2Y = -t * 16
            }
          }

          // Beat 3: 0.64 -> 1.00
          let b3Alpha = 0
          let b3Y = 20
          if (p >= 0.64) {
            if (p < 0.74) {
              const t = (p - 0.64) / 0.1
              b3Alpha = t
              b3Y = (1 - t) * 20
            } else {
              b3Alpha = 1
              b3Y = 0
            }
          }

          if (beats[0]) {
            beats[0].style.opacity = b1Alpha.toFixed(3)
            beats[0].style.transform = `translate3d(0, ${b1Y.toFixed(1)}px, 0)`
          }
          if (beats[1]) {
            beats[1].style.opacity = b2Alpha.toFixed(3)
            beats[1].style.transform = `translate3d(0, ${b2Y.toFixed(1)}px, 0)`
          }
          if (beats[2]) {
            beats[2].style.opacity = b3Alpha.toFixed(3)
            beats[2].style.transform = `translate3d(0, ${b3Y.toFixed(1)}px, 0)`
          }
        }

        ScrollTrigger.create({
          trigger: section,
          start: 'top top',
          end: '+=240%',
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const p = self.progress
            const nextIdx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(p * (TOTAL_FRAMES - 1))))
            if (nextIdx !== targetIndex) {
              targetIndex = nextIdx
              requestDraw()
            }
            updateBeats(p)
          },
        })
      }, section)
    }

    const onReducedChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches)
    }
    mq.addEventListener('change', onReducedChange)

    return () => {
      isDisposed = true
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      ro.disconnect()
      window.removeEventListener('orientationchange', handleResize)
      mq.removeEventListener('change', onReducedChange)
      ctxGsap?.revert()
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      aria-label="BriefReady introduction"
      className="relative h-[100svh] w-full overflow-hidden bg-[#E85B32]"
    >
      <canvas
        ref={canvasRef}
        aria-label="Illustration sequence of a boy lifting a black cat and sitting with it on a curb looking up"
        className="absolute inset-0 block h-full w-full"
      />

      {/* Headlines stay strictly in upper empty wall area */}
      <div className="pointer-events-none relative z-10 mx-auto max-w-6xl px-6 pt-[4.5rem] md:px-12 md:pt-[clamp(1.25rem,3.5svh,2.25rem)]">
        {reducedMotion ? (
          <div className="flex flex-col gap-1 md:max-w-[68%] md:gap-2">
            <h1 className="text-[clamp(2rem,min(5.5vw,7svh),4rem)] font-bold leading-[0.98] tracking-[-0.03em] text-ink">
              One message. Many gaps. BriefReady.
            </h1>
            <p className="text-[clamp(1rem,2vw,1.35rem)] font-medium tracking-[-0.01em] text-ink/90">
              An editable brief, without guessing.
            </p>
          </div>
        ) : (
          <div className="relative min-h-[112px] md:min-h-[124px] md:max-w-[68%]">
            <div
              ref={beat1Ref}
              className="absolute inset-x-0 top-0"
              style={{ willChange: 'transform, opacity' }}
            >
              <h1 className="text-[clamp(2.4rem,min(7vw,8.8svh),5rem)] font-bold leading-[0.95] tracking-[-0.03em] text-ink">
                One message.
              </h1>
            </div>

            <div
              ref={beat2Ref}
              className="absolute inset-x-0 top-0 opacity-0"
              style={{ willChange: 'transform, opacity' }}
            >
              <p className="text-[clamp(2.4rem,min(7vw,8.8svh),5rem)] font-bold leading-[0.95] tracking-[-0.03em] text-ink">
                Many gaps.
              </p>
            </div>

            <div
              ref={beat3Ref}
              className="absolute inset-x-0 top-0 opacity-0"
              style={{ willChange: 'transform, opacity' }}
            >
              <p className="text-[clamp(2.4rem,min(7vw,8.8svh),5rem)] font-bold leading-[0.95] tracking-[-0.03em] text-ink">
                BriefReady.
              </p>
              <p className="mt-2 md:mt-2.5 text-[clamp(1rem,min(2.1vw,2.6svh),1.4rem)] font-medium leading-snug tracking-[-0.01em] text-ink">
                An editable brief, without guessing.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Subtle progressive preload percentage */}
      <div
        aria-live="polite"
        className={`pointer-events-none absolute right-5 bottom-5 z-10 rounded-full bg-cream/90 px-3 py-1 text-xs font-semibold tabular-nums tracking-wide text-ink transition-opacity duration-300 ${
          loadPct >= 100 ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {loadPct}%
      </div>
    </section>
  )
}
