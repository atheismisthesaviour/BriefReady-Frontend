'use client'

import { useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { HeroSequence } from './hero-sequence'
import { RevealWords } from './reveal-words'

gsap.registerPlugin(ScrollTrigger)

const PROBLEM_TAGS = ['How many pages?', 'Who writes content?', 'How quick?'] as const

const THREE_LABELS = [
  {
    label: 'Confirmed',
    badgeClass: 'bg-sage text-cream',
    highlightColor: '#dce6dd',
    quote: '"I will send the logo"',
    outcome: 'Client sends the logo',
  },
  {
    label: 'Unclear',
    badgeClass: 'bg-teal text-cream',
    highlightColor: '#d7e5e4',
    quote: '"make it modern"',
    outcome: 'Which style?',
  },
  {
    label: 'Missing',
    badgeClass: 'bg-ink text-cream',
    highlightColor: '#e7e1d4',
    quote: 'nothing said',
    outcome: 'How many pages?',
  },
] as const

const HOW_IT_READS = [
  {
    phrase: `"I don't want a blog, a shop or a login"`,
    label: 'Not requested',
    badgeClass: 'bg-cream text-ink border border-ink/25',
    highlightColor: '#efe6d5',
  },
  {
    phrase: '"but I need a form"',
    label: 'Confirmed',
    badgeClass: 'bg-sage text-cream',
    highlightColor: '#dce6dd',
  },
  {
    phrase: '"and maybe a gallery later"',
    label: 'Unclear',
    badgeClass: 'bg-teal text-cream',
    highlightColor: '#d7e5e4',
  },
] as const

const FLOW_STEPS = ['Paste', 'Analyse', 'Label', 'Draft', 'Ask', 'Edit', 'Send'] as const

const TEAM = [
  { name: 'Srijan Chatterjee', role: 'Team Leader, Research' },
  { name: 'Misba Miraj', role: 'Backend' },
  { name: 'Anisha Saha', role: 'Backend' },
  { name: 'Divye Garg', role: 'UI/UX' },
  { name: 'Dheer', role: 'Frontend' },
  { name: 'Amrita Ghorai', role: 'Research' },
] as const

export function BriefReadyLanding() {
  const rootRef = useRef<HTMLDivElement>(null)
  const flowSectionRef = useRef<HTMLElement>(null)
  const flowViewportRef = useRef<HTMLDivElement>(null)
  const flowTrackRef = useRef<HTMLOListElement>(null)
  const lenisRef = useRef<Lenis | null>(null)

  const [activeCard, setActiveCard] = useState<number | null>(null)
  const [activePhrase, setActivePhrase] = useState<number | null>(null)
  const [activeMember, setActiveMember] = useState<string | null>(null)
  const [backTopActive, setBackTopActive] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const touchMq = window.matchMedia('(hover: none)')

    let lenis: Lenis | null = null
    let tickerFn: ((time: number) => void) | null = null

    if (!reducedMq.matches) {
      lenis = new Lenis({
        lerp: 0.1,
        smoothWheel: true,
      })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)

      tickerFn = (time: number) => {
        lenis?.raf(time * 1000)
      }
      gsap.ticker.add(tickerFn)
      gsap.ticker.lagSmoothing(0)
    }

    const mm = gsap.matchMedia()

    const ctx = gsap.context(() => {
      // Masked word-by-word text reveal
      const revealEls = gsap.utils.toArray<HTMLElement>('[data-reveal-words]')
      revealEls.forEach((el) => {
        const words = el.querySelectorAll<HTMLElement>('.word-inner')
        if (words.length === 0) return

        if (reducedMq.matches) {
          gsap.fromTo(
            el,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.35,
              ease: 'power1.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 90%',
                once: true,
              },
            }
          )
        } else {
          gsap.fromTo(
            words,
            { yPercent: 115, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.045,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: el,
                start: 'top 86%',
                once: true,
              },
            }
          )
        }
      })

      // Phrase-by-phrase reveal in "How it reads"
      const phraseRows = gsap.utils.toArray<HTMLElement>('[data-read-row]')
      phraseRows.forEach((row, index) => {
        if (reducedMq.matches) {
          gsap.fromTo(
            row,
            { opacity: 0 },
            {
              opacity: 1,
              duration: 0.3,
              scrollTrigger: { trigger: row, start: 'top 90%', once: true },
            }
          )
          row.classList.add('is-active')
          return
        }

        gsap.fromTo(
          row,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            delay: index * 0.06,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: row,
              start: 'top 84%',
              once: true,
              onEnter: () => {
                row.classList.add('is-active')
              },
            },
          }
        )
      })

      // Touch screens: activate card highlighter sweeps in-view
      if (touchMq.matches) {
        const touchCards = gsap.utils.toArray<HTMLElement>('[data-touch-highlight]')
        touchCards.forEach((card) => {
          ScrollTrigger.create({
            trigger: card,
            start: 'top 78%',
            end: 'bottom 25%',
            onEnter: () => card.classList.add('is-active'),
            onLeaveBack: () => card.classList.remove('is-active'),
          })
        })
      }

      // Subtle transform-only parallax (lighter on mobile, disabled for reduced motion)
      mm.add(
        {
          isDesktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
          isMobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const { isMobile } = context.conditions as { isDesktop: boolean; isMobile: boolean }
          const factor = isMobile ? 0.4 : 1

          const parallaxEls = gsap.utils.toArray<HTMLElement>('[data-parallax]')
          parallaxEls.forEach((el) => {
            const amount = Number(el.dataset.parallax || 0) * factor
            if (!amount) return
            gsap.fromTo(
              el,
              { y: -amount },
              {
                y: amount,
                ease: 'none',
                scrollTrigger: {
                  trigger: el,
                  start: 'top bottom',
                  end: 'bottom top',
                  scrub: true,
                },
              }
            )
          })
        }
      )

      // Flow section: horizontal scroll on desktop/tablet, vertical stack on mobile
      mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
        const section = flowSectionRef.current
        const viewport = flowViewportRef.current
        const track = flowTrackRef.current
        if (!section || !viewport || !track) return

        const getScrollDistance = () => Math.max(0, track.scrollWidth - viewport.clientWidth)

        if (getScrollDistance() <= 8) return

        gsap.to(track, {
          x: () => -getScrollDistance(),
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top top',
            end: () => `+=${Math.max(480, getScrollDistance() * 1.15)}`,
            pin: true,
            scrub: 0.5,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })
      })
    }, root)

    const onOrientationOrResize = () => {
      ScrollTrigger.refresh()
    }
    window.addEventListener('orientationchange', onOrientationOrResize)
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh()
    })

    return () => {
      window.removeEventListener('orientationchange', onOrientationOrResize)
      mm.revert()
      ctx.revert()
      if (tickerFn) gsap.ticker.remove(tickerFn)
      lenis?.destroy()
      lenisRef.current = null
    }
  }, [])

  const scrollToTop = () => {
    setBackTopActive(true)
    window.setTimeout(() => setBackTopActive(false), 320)
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.1 })
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
  }

  return (
    <div ref={rootRef} className="min-h-[100svh] bg-wall text-ink">
      {/* 1. Hero over frame sequence */}
      <HeroSequence />

      <main>
        {/* 2. Problem */}
        <section
          aria-labelledby="problem-heading"
          className="relative mx-auto flex min-h-[75svh] max-w-6xl flex-col justify-center px-6 py-28 md:px-12 md:py-40"
        >
          <div className="mb-8 flex flex-wrap gap-3 md:mb-10 md:gap-4" aria-hidden="false">
            <span
              data-parallax="-14"
              className="card-lift inline-block rounded-full bg-cream px-4 py-2 text-sm font-medium text-ink md:text-base"
            >
              {PROBLEM_TAGS[0]}
            </span>
            <span
              data-parallax="18"
              className="card-lift inline-block rounded-full bg-teal px-4 py-2 text-sm font-medium text-cream md:ml-8 md:text-base"
            >
              {PROBLEM_TAGS[1]}
            </span>
          </div>

          <div data-parallax="-10" className="max-w-4xl">
            <RevealWords
              as="h2"
              text="Build a modern website quickly."
              className="text-[clamp(2.4rem,6.5vw,5.25rem)] font-bold leading-[0.98] tracking-[-0.03em] text-ink"
            />
          </div>

          <div className="mt-8 flex justify-start md:mt-10 md:justify-end">
            <span
              data-parallax="16"
              className="card-lift inline-block rounded-full bg-sage px-4 py-2 text-sm font-medium text-cream md:text-base"
            >
              {PROBLEM_TAGS[2]}
            </span>
          </div>
        </section>

        {/* 3. Evidence */}
        <section
          aria-labelledby="evidence-heading"
          className="border-t border-ink/15 bg-cream text-ink"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-28 md:gap-16 md:px-12 md:py-40">
            <p
              id="evidence-heading"
              className="text-xs font-semibold uppercase tracking-[0.14em] text-teal md:text-sm"
            >
              Freelancers&apos; top challenge
            </p>

            <div className="grid grid-cols-1 gap-12 md:grid-cols-2 md:gap-16">
              <div data-parallax="-16" className="flex flex-col gap-2">
                <p className="text-[clamp(2.75rem,6.5vw,5rem)] font-bold leading-[0.98] tracking-[-0.03em] tabular-nums">
                  36.1%<span className="font-medium">: unclear scope</span>
                </p>
              </div>

              <div data-parallax="16" className="flex flex-col gap-2">
                <p className="text-[clamp(2.75rem,6.5vw,5rem)] font-bold leading-[0.98] tracking-[-0.03em] tabular-nums">
                  35.6%<span className="font-medium">: poor communication</span>
                </p>
              </div>
            </div>

            <p className="text-xs font-medium tracking-wide text-ink/65 md:text-sm">
              iHire survey, via SelfEmployed.com.
            </p>
          </div>
        </section>

        {/* 4. Three labels */}
        <section
          aria-label="Three labels"
          className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-7">
            {THREE_LABELS.map((item, idx) => {
              const isActive = activeCard === idx
              return (
                <article
                  key={item.label}
                  data-touch-highlight
                  data-parallax={idx === 1 ? '14' : '-10'}
                  onClick={() => setActiveCard(isActive ? null : idx)}
                  className={`group card-lift flex min-h-[260px] cursor-pointer flex-col justify-between rounded-2xl bg-cream p-8 text-ink md:min-h-[310px] md:p-9 ${
                    isActive ? 'is-active' : ''
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.1em] ${item.badgeClass}`}
                    >
                      {item.label}
                    </span>
                  </div>

                  <p className="my-8 text-[clamp(1.35rem,2.4vw,1.85rem)] font-semibold leading-snug tracking-[-0.02em]">
                    <span
                      className="quote-highlight-bar"
                      style={{ ['--highlight-color' as string]: item.highlightColor }}
                    >
                      {item.quote}
                    </span>
                  </p>

                  <p className="text-base font-medium text-ink/80 md:text-lg">
                    → {item.outcome}
                  </p>
                </article>
              )
            })}
          </div>
        </section>

        {/* 5. How it reads */}
        <section
          aria-label="How it reads"
          className="border-t border-ink/15 bg-cream text-ink"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-28 md:gap-14 md:px-12 md:py-40">
            {HOW_IT_READS.map((row, idx) => {
              const isActive = activePhrase === idx
              return (
                <div
                  key={row.phrase}
                  data-read-row
                  onClick={() => setActivePhrase(isActive ? null : idx)}
                  className={`group flex cursor-pointer flex-col items-start justify-between gap-4 border-b border-ink/15 pb-8 last:border-b-0 last:pb-0 md:flex-row md:items-center md:gap-8 md:pb-10 ${
                    isActive ? 'is-active' : ''
                  }`}
                >
                  <p className="text-[clamp(1.5rem,3.4vw,2.75rem)] font-bold leading-tight tracking-[-0.025em]">
                    <span
                      className="quote-highlight-bar"
                      style={{ ['--highlight-color' as string]: row.highlightColor }}
                    >
                      {row.phrase}
                    </span>
                  </p>

                  <div className="flex shrink-0 items-center gap-3">
                    <span aria-hidden="true" className="text-lg font-medium text-ink/50">
                      →
                    </span>
                    <span
                      className={`inline-block rounded-full px-4 py-1.5 text-sm font-semibold tracking-wide ${row.badgeClass}`}
                    >
                      {row.label}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* 6. Flow: horizontal scroll on desktop/tablet, vertical on mobile */}
        <section
          ref={flowSectionRef}
          aria-label="BriefReady workflow"
          className="relative overflow-hidden bg-wall text-ink md:flex md:h-[100svh] md:items-center"
        >
          <div
            ref={flowViewportRef}
            className="mx-auto w-full max-w-none overflow-hidden px-6 py-24 md:px-0 md:py-0"
          >
            <ol
              ref={flowTrackRef}
              className="flex flex-col gap-4 md:w-max md:flex-row md:items-center md:gap-8 md:px-16 lg:px-24"
            >
              {FLOW_STEPS.map((step, index) => (
                <li
                  key={step}
                  className="flex flex-col items-start gap-4 md:flex-row md:items-center md:gap-8"
                >
                  <div className="card-lift flex w-full items-baseline justify-between rounded-2xl bg-cream px-7 py-6 text-ink md:h-[260px] md:w-[280px] md:flex-col md:justify-between md:p-9 lg:w-[320px]">
                    <span className="text-xs font-semibold tabular-nums tracking-[0.14em] text-teal">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[clamp(1.85rem,3.6vw,3rem)] font-bold leading-none tracking-[-0.03em]">
                      {step}
                    </span>
                  </div>

                  {index < FLOW_STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="self-center text-2xl font-bold text-ink md:text-3xl"
                    >
                      <span className="md:hidden">↓</span>
                      <span className="hidden md:inline">→</span>
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 7. Trust */}
        <section
          aria-label="Trust principles"
          className="border-t border-ink/15 bg-cream text-ink"
        >
          <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-28 md:gap-12 md:px-12 md:py-40">
            <div className="flex flex-col gap-4 md:gap-6">
              <RevealWords
                as="p"
                text="Nothing invented."
                className="text-[clamp(2.2rem,5.5vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.03em]"
              />
              <RevealWords
                as="p"
                text="Your message stays in your browser."
                className="text-[clamp(2.2rem,5.5vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.03em] text-sage"
              />
              <RevealWords
                as="p"
                text="You decide."
                className="text-[clamp(2.2rem,5.5vw,4.5rem)] font-bold leading-[1.02] tracking-[-0.03em]"
              />
            </div>

            <p className="mt-4 max-w-xl text-sm font-medium text-ink/70 md:text-base">
              Optional AI sees only project type and labels. Planned.
            </p>
          </div>
        </section>

        {/* 8. Team */}
        <section
          aria-labelledby="team-heading"
          className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40"
        >
          <div className="mb-12 flex flex-col gap-2 md:mb-16">
            <h2
              id="team-heading"
              className="text-[clamp(2rem,4.5vw,3.5rem)] font-bold leading-none tracking-[-0.03em] text-ink"
            >
              Team DeCoders
            </h2>
            <p className="text-base font-medium text-ink/85 md:text-lg">NIT Durgapur</p>
          </div>

          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {TEAM.map((member) => {
              const isOpen = activeMember === member.name
              return (
                <li key={member.name}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setActiveMember(isOpen ? null : member.name)}
                    className={`group card-lift flex w-full flex-col items-start justify-between rounded-2xl bg-cream p-6 text-left text-ink md:p-7 ${
                      isOpen ? 'is-active' : ''
                    }`}
                  >
                    <span className="text-xl font-bold tracking-[-0.02em] md:text-2xl">
                      {member.name}
                    </span>
                    <span
                      className={`mt-2 text-sm font-medium text-teal transition-all duration-200 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100 ${
                        isOpen
                          ? 'translate-y-0 opacity-100'
                          : 'pointer-events-none translate-y-1 opacity-0'
                      }`}
                    >
                      {member.role}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </main>

      {/* 9. Footer */}
      <footer className="border-t border-ink/20 bg-cream text-ink">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-6 py-20 sm:flex-row sm:items-center md:px-12 md:py-24">
          <p className="text-[clamp(1.75rem,4vw,3rem)] font-bold leading-none tracking-[-0.03em]">
            Ask before you build.
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            style={{
              ['--sweep-bg' as string]: '#111314',
              ['--sweep-ink' as string]: '#FBF7EE',
            }}
            className={`btn-sweep cursor-pointer rounded-full border-2 border-ink px-7 py-3.5 text-sm font-semibold tracking-wide text-ink md:text-base ${
              backTopActive ? 'is-active' : ''
            }`}
          >
            Back to top
          </button>
        </div>
      </footer>
    </div>
  )
}
