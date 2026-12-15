"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  CheckCircle2,
  FileText,
  HelpCircle,
  SearchCheck,
  Sparkles,
} from "lucide-react";
import { BirdMascot } from "@/components/landing/BirdMascot";

const FEATURE_CARDS = [
  {
    step: "01",
    title: "Understand Client Requests",
    description:
      "Split messy chat and email messages into sentence parts. Track refusals like “don't want”, doubts like “maybe”, and exact client quotes.",
    badge: "Confirmed",
    badgeStyle: "border-[#B5D7C2] bg-[#E6F2EA] text-[#2B6649]",
    sampleQuote: '“I will send the logo”',
    sampleResult: "Client sends logo (quote verified)",
    icon: SearchCheck,
  },
  {
    step: "02",
    title: "Identify Missing Requirements",
    description:
      "Check every message against structured project checklists. Flag vague terms like “modern” or “ASAP” and spotlight unspoken decisions.",
    badge: "Unclear & Missing",
    badgeStyle: "border-[#E5C88B] bg-[#FBF0DA] text-[#945B14]",
    sampleQuote: '“make it modern” · nothing said',
    sampleResult: "Asks style, page count & deadline",
    icon: HelpCircle,
  },
  {
    step: "03",
    title: "Create Clear Project Briefs",
    description:
      "Build an editable brief from Confirmed facts only, mark open gaps as To be confirmed, and export prioritised client questions in one click.",
    badge: "Editable Brief",
    badgeStyle: "border-[#E7ACA0] bg-[#FCE9E4] text-[#A44232]",
    sampleQuote: "Deliverables + Priority Qs",
    sampleResult: "Copy or Download PDF ready",
    icon: FileText,
  },
];

export function LandingShowcase() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const birdWrapRef = useRef<HTMLDivElement | null>(null);
  const clipRectRef = useRef<SVGRectElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const section = sectionRef.current;
    if (!section) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      // Desktop: continuous pinned ScrollTrigger moving spotlight from Card 1 -> Card 2 -> Card 3
      mm.add("(min-width: 768px)", () => {
        const [c1, c2, c3] = cardRefs.current;
        if (!c1 || !c2 || !c3) return;

        // Initial positions: Card 1 rises into focus near center, Cards 2 & 3 wait slightly lower
        gsap.set(c1, { y: -12, scale: 1.04, opacity: 1, zIndex: 3 });
        gsap.set(c2, { y: 18, scale: 0.94, opacity: 0.78, zIndex: 1 });
        gsap.set(c3, { y: 24, scale: 0.92, opacity: 0.72, zIndex: 1 });

        if (birdWrapRef.current) {
          gsap.set(birdWrapRef.current, { left: "16%", y: 0, rotate: 0 });
        }
        if (clipRectRef.current) {
          gsap.set(clipRectRef.current, { attr: { width: 160 } });
        }

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top 14%",
            end: "+=1400",
            scrub: 0.4,
            pin: true,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        });

        // Stage 1 -> 2: Card 1 settles, Card 2 rises smoothly into central featured position
        tl.to(c1, { y: 8, scale: 0.96, opacity: 0.85, zIndex: 1, duration: 1 }, 0)
          .to(c2, { y: -12, scale: 1.05, opacity: 1, zIndex: 3, duration: 1 }, 0)
          .to(c3, { y: 12, scale: 0.95, opacity: 0.8, zIndex: 1, duration: 1 }, 0);

        if (birdWrapRef.current) {
          tl.to(
            birdWrapRef.current,
            { left: "50%", y: -18, rotate: -4, duration: 0.5 },
            0
          ).to(
            birdWrapRef.current,
            { left: "50%", y: 0, rotate: 0, duration: 0.5 },
            0.5
          );
        }
        if (clipRectRef.current) {
          tl.to(clipRectRef.current, { attr: { width: 500 }, duration: 1 }, 0);
        }

        // Stage 2 -> 3: Card 2 settles, Card 3 rises smoothly into final featured position
        tl.to(c2, { y: 0, scale: 1, opacity: 0.92, zIndex: 1, duration: 1 }, 1)
          .to(c1, { y: 0, scale: 1, opacity: 0.92, zIndex: 1, duration: 1 }, 1)
          .to(c3, { y: -12, scale: 1.05, opacity: 1, zIndex: 3, duration: 1 }, 1);

        if (birdWrapRef.current) {
          tl.to(
            birdWrapRef.current,
            { left: "84%", y: -18, rotate: -4, duration: 0.5 },
            1
          ).to(
            birdWrapRef.current,
            { left: "84%", y: 0, rotate: 0, duration: 0.5 },
            1.5
          );
        }
        if (clipRectRef.current) {
          tl.to(clipRectRef.current, { attr: { width: 840 }, duration: 1 }, 1);
        }

        // Final settle: all three cards rest cleanly in balanced final row
        tl.to([c1, c2, c3], { y: 0, scale: 1, opacity: 1, duration: 0.4 }, 2);
      });

      // Mobile: proportional continuous scrub reveal as each card scrolls into view
      mm.add("(max-width: 767px)", () => {
        cardRefs.current.forEach((card) => {
          if (!card) return;
          gsap.fromTo(
            card,
            { y: 24, opacity: 0.65 },
            {
              y: 0,
              opacity: 1,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top 88%",
                end: "top 48%",
                scrub: 0.3,
              },
            }
          );
        });
      });

      return () => mm.revert();
    }, section);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <section
      id="features"
      ref={sectionRef}
      className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 pb-16"
    >
      {/* Faded floating UI decorations flanking the showcase */}
      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none select-none absolute -left-8 top-24 w-44 rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9]/75 p-3.5 shadow-sm opacity-65 animate-float-slow"
        style={{ "--float-rotate": "-7deg" } as React.CSSProperties}
      >
        <div className="flex items-center gap-2 text-[11px] font-semibold text-[#2B6649]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Quote Verified
        </div>
        <div className="mt-2 h-2 w-28 rounded-full bg-[#E8D8C3]/80" />
        <div className="mt-1.5 h-2 w-20 rounded-full bg-[#E8D8C3]/55" />
      </div>

      <div
        aria-hidden="true"
        className="hidden lg:block pointer-events-none select-none absolute -right-8 top-28 w-48 rounded-2xl border border-[#E8D8C3] bg-[#FFFDF9]/75 p-3.5 shadow-sm opacity-65 animate-float-slow"
        style={
          {
            "--float-rotate": "6deg",
            animationDelay: "1.4s",
          } as React.CSSProperties
        }
      >
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#B9512D]">
          <Sparkles className="h-3.5 w-3.5" />
          Privacy Guard
        </div>
        <p className="mt-1.5 text-[10px] text-[#5C5952] leading-snug">
          Labels only — client message stays local.
        </p>
      </div>

      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none select-none absolute left-10 -bottom-2 rounded-xl border border-[#E5C88B]/70 bg-[#FBF0DA]/70 px-3 py-2 text-[11px] font-medium text-[#945B14] opacity-75 -rotate-3"
      >
        “ASAP” → Flagged Unclear
      </div>

      <div
        aria-hidden="true"
        className="hidden md:block pointer-events-none select-none absolute right-12 -bottom-2 rounded-xl border border-[#E7ACA0]/70 bg-[#FCE9E4]/70 px-3 py-2 text-[11px] font-medium text-[#A44232] opacity-75 rotate-2"
      >
        Page count → Missing
      </div>

      {/* Desktop Curved Flight Track + Dotted Trail */}
      <div className="relative hidden md:block h-16 mb-2">
        <svg
          className="absolute inset-0 w-full h-14 overflow-visible pointer-events-none"
          viewBox="0 0 1000 56"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <clipPath id="desktop-flight-trail-clip">
              <rect ref={clipRectRef} x="0" y="-30" width="160" height="110" />
            </clipPath>
          </defs>

          <path
            d="M 160 38 Q 330 -8 500 38 Q 670 -8 840 38"
            fill="none"
            stroke="#D98262"
            strokeOpacity="0.18"
            strokeWidth="2"
            strokeDasharray="5 7"
          />

          <path
            d="M 160 38 Q 330 -8 500 38 Q 670 -8 840 38"
            fill="none"
            stroke="#B9512D"
            strokeOpacity="0.72"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="5 7"
            clipPath="url(#desktop-flight-trail-clip)"
          />

          {[160, 500, 840].map((cx) => (
            <circle key={cx} cx={cx} cy={38} r={3.5} fill="#B9512D" />
          ))}
        </svg>

        <div
          ref={birdWrapRef}
          className="absolute top-0 -translate-x-1/2"
          style={{ left: "16%" }}
        >
          <BirdMascot isFlying className="scale-90" />
        </div>
      </div>

      {/* Three Feature Cards (One horizontal row on desktop md+) */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-7">
        {FEATURE_CARDS.map((card, idx) => {
          const Icon = card.icon;
          return (
            <article
              key={card.step}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              tabIndex={0}
              className="card-warm rounded-3xl p-6 lg:p-7 flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-[#B9512D]/40"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#F3E8D7] text-[#B9512D] border border-[#E8D8C3]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${card.badgeStyle}`}
                  >
                    {card.badge}
                  </span>
                </div>

                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B9512D]">
                  Step {card.step}
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-[#292A27] leading-snug">
                  {card.title}
                </h2>
                <p className="mt-2.5 text-sm text-[#5C5952] leading-relaxed">
                  {card.description}
                </p>
              </div>

              <div className="mt-5 rounded-2xl border border-[#E8D8C3] bg-[#F8F0E3]/80 p-3.5">
                <p className="font-mono-quote text-xs text-[#292A27] truncate">
                  {card.sampleQuote}
                </p>
                <p className="mt-1 text-xs font-semibold text-[#B9512D]">
                  → {card.sampleResult}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
