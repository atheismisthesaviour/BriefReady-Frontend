"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const STORY_STEPS = [
  {
    eyebrow: "01 · Prepare smarter",
    heading: "Everything you need to clarify a request, in one place.",
    caption:
      "Paste the raw client chat or email without rewriting a word. BriefReady keeps the original message beside every step.",
  },
  {
    eyebrow: "02 · Review with proof",
    heading: "Turn messy messages into clear, checkable facts.",
    caption:
      "Every Confirmed requirement must point back to the client's exact words — never silent assumptions.",
  },
  {
    eyebrow: "03 · Ask with confidence",
    heading: "Spot vague wording and missing decisions early.",
    caption:
      "Flag terms like “modern” or “ASAP” and surface unanswered page, content, or deadline questions before work begins.",
  },
  {
    eyebrow: "04 · Stay organised",
    heading: "Keep your brief, deliverables, and questions moving.",
    caption:
      "Edit every section, prioritise client questions, and export a clean PDF or clipboard-ready brief in seconds.",
  },
];

export function ScrollStorySection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visibleSteps, setVisibleSteps] = useState<boolean[]>([
    false,
    false,
    false,
    false,
  ]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      const id = window.requestAnimationFrame(() =>
        setVisibleSteps([true, true, true, true])
      );
      return () => window.cancelAnimationFrame(id);
    }

    const nodes = containerRef.current?.querySelectorAll("[data-story-index]");
    if (!nodes || nodes.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const idx = Number(
            (entry.target as HTMLElement).dataset.storyIndex ?? -1
          );
          if (idx >= 0) {
            setVisibleSteps((prev) => {
              if (prev[idx]) return prev;
              const next = [...prev];
              next[idx] = true;
              return next;
            });
          }
        });
      },
      { threshold: 0.25, rootMargin: "0px 0px -40px 0px" }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="scroll-story"
      className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
    >
      <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
        <p className="text-xs font-bold uppercase tracking-widest text-[#B9512D]">
          The BriefReady Flow
        </p>
        <h2 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#292A27]">
          From one pasted message to a brief{" "}
          <span className="font-editorial italic text-[#B9512D]">
            you can trust.
          </span>
        </h2>
      </div>

      <div ref={containerRef} className="relative space-y-8 sm:space-y-12">
        {/* Vertical subtle editorial guide line */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute left-1/2 top-4 bottom-4 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#E8D8C3] to-transparent"
        />

        {STORY_STEPS.map((item, idx) => {
          const isEven = idx % 2 === 0;
          const isVisible = visibleSteps[idx];
          return (
            <div
              key={item.eyebrow}
              data-story-index={idx}
              className={`relative grid grid-cols-1 sm:grid-cols-2 gap-6 items-center transition-all duration-700 ease-out ${
                isVisible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-8"
              }`}
            >
              {/* Alternating editorial text & caption placement */}
              <div
                className={`${
                  isEven
                    ? "sm:text-right sm:pr-10"
                    : "sm:col-start-2 sm:pl-10"
                }`}
              >
                <span className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#B9512D]">
                  {item.eyebrow}
                </span>
                <h3 className="mt-3 text-xl sm:text-2xl font-extrabold text-[#292A27] leading-snug">
                  {item.heading}
                </h3>
                <p className="mt-2.5 text-sm sm:text-base text-[#5C5952] leading-relaxed">
                  {item.caption}
                </p>
              </div>

              {/* Center dot on desktop */}
              <div
                aria-hidden="true"
                className={`hidden sm:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-[#B9512D] transition-colors duration-500 ${
                  isVisible ? "bg-[#B9512D]" : "bg-[#F8F0E3]"
                }`}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-center gap-3.5">
        <Link
          href="/request-input"
          className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
        >
          Create a Brief
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-full border border-[#E8D8C3] bg-[#FFFDF9] px-6 py-2.5 text-sm font-semibold text-[#292A27] hover:bg-[#F3E8D7] transition-colors"
        >
          Open Workspace
        </Link>
      </div>
    </section>
  );
}
