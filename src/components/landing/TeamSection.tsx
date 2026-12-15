"use client";

import React, { useEffect, useRef, useState } from "react";

const TEAM_MEMBERS = [
  "Srijan Chatterjee",
  "Misba Miraj",
  "Divye Garg",
  "Dheer Doshi",
  "Amrita Ghorai",
];

export function TeamSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      const id = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(id);
    }

    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="team-decoders-heading"
      className="bg-[#B9512D] text-[#FFFDF9] py-16 sm:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div
          className={`transition-all duration-700 ease-out ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <h2
            id="team-decoders-heading"
            className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FFFDF9]"
          >
            Team DeCoders
          </h2>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#F8F0E3]/90">
            NIT Durgapur
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {TEAM_MEMBERS.map((member, idx) => (
            <div
              key={member}
              style={{
                transitionDelay: `${idx * 70}ms`,
              }}
              className={`rounded-2xl bg-[#FFFDF9] text-[#292A27] px-6 py-6 shadow-[0_14px_30px_-14px_rgba(41,42,39,0.28)] border border-[#E8D8C3] transition-all duration-500 ease-out hover:-translate-y-0.5 ${
                visible
                  ? "opacity-100 translate-y-0"
                  : "opacity-0 translate-y-6"
              }`}
            >
              <p className="text-base sm:text-lg font-bold tracking-tight">
                {member}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
