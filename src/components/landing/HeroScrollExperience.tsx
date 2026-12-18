"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowRight, LoaderCircle } from "lucide-react";

const TOTAL_FRAMES = 244;

function getFramePath(index: number): string {
  const num = String(Math.min(TOTAL_FRAMES, Math.max(1, index + 1))).padStart(
    3,
    "0"
  );
  return `/assets/animations/scroll-frames/ezgif-frame-${num}.jpg`;
}

const SCROLL_LINES = [
  {
    step: "01",
    text: "Turn vague requests into clarity.",
    sub: "One pasted client message in. Zero guesswork.",
  },
  {
    step: "02",
    text: "Separate confirmed facts from assumptions.",
    sub: "Every Confirmed item links to the client's exact words.",
  },
  {
    step: "03",
    text: "Find missing details before work begins.",
    sub: "Spot vague wording and unanswered scope early.",
  },
  {
    step: "04",
    text: "Create briefs you can trust.",
    sub: "Edit, prioritise questions, and export in one click.",
  },
];

type FrameDrawable = ImageBitmap | HTMLImageElement;

function isDrawableReady(item: FrameDrawable | null | undefined): item is FrameDrawable {
  if (!item) return false;
  if (typeof ImageBitmap !== "undefined" && item instanceof ImageBitmap) {
    return item.width > 0 && item.height > 0;
  }
  const img = item as HTMLImageElement;
  return img.complete && img.naturalWidth > 0;
}

function getDrawableSize(item: FrameDrawable): { w: number; h: number } {
  if (typeof ImageBitmap !== "undefined" && item instanceof ImageBitmap) {
    return { w: item.width, h: item.height };
  }
  const img = item as HTMLImageElement;
  return { w: img.naturalWidth, h: img.naturalHeight };
}

export function HeroScrollExperience() {
  const pinWrapperRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallbackImgRef = useRef<HTMLImageElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLSpanElement | null>(null);
  const stageBadgeRef = useRef<HTMLSpanElement | null>(null);
  const introOverlayRef = useRef<HTMLDivElement | null>(null);
  const lineOverlayRefs = useRef<Array<HTMLDivElement | null>>([]);

  const framesRef = useRef<Array<FrameDrawable | null>>(
    new Array(TOTAL_FRAMES).fill(null)
  );
  const canvasSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const currentFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);
  const rafDrawRef = useRef<number | null>(null);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [isFrameReady, setIsFrameReady] = useState(false);

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    const container = pinWrapperRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const compactViewport = window.matchMedia("(max-width: 1023px)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, compactViewport ? 1.5 : 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    canvasSizeRef.current = { w: targetW, h: targetH };
  }, []);

  const drawFrame = useCallback((targetIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const { w: targetW, h: targetH } = canvasSizeRef.current;
    if (targetW === 0 || targetH === 0) return;

    const ctx = canvas.getContext("2d", { alpha: false, colorSpace: "srgb" });
    if (!ctx) return;

    let drawable = framesRef.current[targetIndex];
    if (!isDrawableReady(drawable)) {
      for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
        const prev = framesRef.current[targetIndex - offset];
        if (isDrawableReady(prev)) {
          drawable = prev;
          break;
        }
        const next = framesRef.current[targetIndex + offset];
        if (isDrawableReady(next)) {
          drawable = next;
          break;
        }
      }
    }

    if (!isDrawableReady(drawable)) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const { w: iw, h: ih } = getDrawableSize(drawable);
    const scale = Math.max(targetW / iw, targetH / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (targetW - drawW) * 0.5;
    const dy = (targetH - drawH) * 0.38;

    ctx.drawImage(drawable, dx, dy, drawW, drawH);
    lastDrawnFrameRef.current = targetIndex;

    if (fallbackImgRef.current && fallbackImgRef.current.style.opacity !== "0") {
      fallbackImgRef.current.style.opacity = "0";
      fallbackImgRef.current.style.pointerEvents = "none";
    }
  }, []);

  const scheduleDraw = useCallback(
    (frameIndex: number, force = false) => {
      currentFrameRef.current = frameIndex;
      if (!force && lastDrawnFrameRef.current === frameIndex) return;
      if (rafDrawRef.current !== null) {
        cancelAnimationFrame(rafDrawRef.current);
      }
      rafDrawRef.current = requestAnimationFrame(() => {
        rafDrawRef.current = null;
        drawFrame(currentFrameRef.current);
      });
    },
    [drawFrame]
  );

  // Preload & decode all 244 frames via bounded 4-worker queue (coarse pass first)
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      const id = window.requestAnimationFrame(() => setReducedMotion(true));
      return () => window.cancelAnimationFrame(id);
    }

    syncCanvasSize();
    let cancelled = false;
    const store = framesRef.current;

    const loadFrame = async (idx: number): Promise<void> => {
      if (cancelled || store[idx]) return;
      const url = getFramePath(idx);
      try {
        if (typeof createImageBitmap === "function") {
          const res = await fetch(url);
          if (!res.ok) return;
          const blob = await res.blob();
          if (cancelled) return;
          const bitmap = await createImageBitmap(blob, {
            premultiplyAlpha: "none",
            colorSpaceConversion: "default",
          });
          if (cancelled) {
            bitmap.close();
            return;
          }
          store[idx] = bitmap;
        } else {
          await new Promise<void>((resolve) => {
            const img = new Image();
            img.decoding = "async";
            img.src = url;
            img.onload = () => {
              store[idx] = img;
              resolve();
            };
            img.onerror = () => resolve();
          });
        }

        if (!cancelled && Math.abs(currentFrameRef.current - idx) <= 2) {
          scheduleDraw(currentFrameRef.current, true);
        }
      } catch {
        // Gracefully skip unavailable frame; drawFrame uses nearest neighbor
      }
    };

    // Load fewer frames on compact / data-saving devices. drawFrame falls back
    // to the nearest decoded frame, keeping the scroll experience usable.
    const compactViewport = window.matchMedia("(max-width: 1023px)").matches;
    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean };
    }).connection;
    const saveData = connection?.saveData === true;
    const frameStep = saveData ? 3 : compactViewport ? 2 : 1;

    // Build a coarse-first queue so early scroll positions become available quickly.
    const queue: number[] = [0];
    const seen = new Set<number>([0]);
    for (let i = frameStep * 6; i < TOTAL_FRAMES; i += frameStep * 6) {
      queue.push(i);
      seen.add(i);
    }
    for (let i = frameStep; i < TOTAL_FRAMES; i += frameStep) {
      if (!seen.has(i)) queue.push(i);
    }

    let cursor = 0;
    const workerCount = saveData ? 1 : compactViewport ? 2 : 3;
    const runWorker = async () => {
      while (!cancelled && cursor < queue.length) {
        const nextIdx = queue[cursor++];
        await loadFrame(nextIdx);
      }
    };

    // Paint frame 0 immediately, then launch 4 concurrent preloader workers
    loadFrame(0).then(() => {
      if (!cancelled) {
        setIsFrameReady(isDrawableReady(store[0]));
        scheduleDraw(0, true);
        ScrollTrigger.refresh();
      }
      for (let w = 0; w < workerCount; w++) {
        void runWorker();
      }
    });

    const handleResize = () => {
      syncCanvasSize();
      scheduleDraw(currentFrameRef.current, true);
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", handleResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && pinWrapperRef.current) {
      resizeObserver = new ResizeObserver(() => {
        syncCanvasSize();
        scheduleDraw(currentFrameRef.current, true);
      });
      resizeObserver.observe(pinWrapperRef.current);
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      if (resizeObserver) resizeObserver.disconnect();
      if (rafDrawRef.current !== null) {
        cancelAnimationFrame(rafDrawRef.current);
      }
      for (let i = 0; i < store.length; i++) {
        const item = store[i];
        if (typeof ImageBitmap !== "undefined" && item instanceof ImageBitmap) {
          item.close();
        }
        store[i] = null;
      }
    };
  }, [scheduleDraw, syncCanvasSize]);

  // Single GSAP ScrollTrigger with direct 1:1 scrub and zero React re-renders on scroll
  useEffect(() => {
    if (reducedMotion) return;
    const triggerEl = pinWrapperRef.current;
    if (!triggerEl) return;

    gsap.registerPlugin(ScrollTrigger);

    const updateOverlaysDOM = (p: number) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${Math.max(2, p * 100)}%`;
      }

      const activeStage =
        p < 0.14 ? -1 : p < 0.36 ? 0 : p < 0.58 ? 1 : p < 0.8 ? 2 : 3;

      if (stageBadgeRef.current) {
        stageBadgeRef.current.textContent =
          activeStage < 0 ? "· Intro" : `· 0${activeStage + 1} / 04`;
      }

      if (scrollHintRef.current) {
        scrollHintRef.current.textContent =
          p >= 0.94 ? "Continue to cards" : "Scroll to scrub";
      }

      if (introOverlayRef.current) {
        const showIntro = activeStage < 0;
        introOverlayRef.current.style.opacity = showIntro ? "1" : "0";
        introOverlayRef.current.style.transform = showIntro
          ? "translateY(0px)"
          : "translateY(-16px)";
      }

      for (let i = 0; i < SCROLL_LINES.length; i++) {
        const node = lineOverlayRefs.current[i];
        if (!node) continue;
        if (activeStage === i) {
          node.style.opacity = "1";
          node.style.transform = "translateY(0px)";
        } else if (activeStage > i) {
          node.style.opacity = "0";
          node.style.transform = "translateY(-20px)";
        } else {
          node.style.opacity = "0";
          node.style.transform = "translateY(20px)";
        }
      }
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: triggerEl,
        start: "top top",
        end: "+=1800",
        scrub: true,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress;
          const nextFrame = Math.min(
            TOTAL_FRAMES - 1,
            Math.max(0, Math.round(p * (TOTAL_FRAMES - 1)))
          );
          scheduleDraw(nextFrame);
          updateOverlaysDOM(p);
        },
      });
    }, triggerEl);

    return () => {
      ctx.revert();
    };
  }, [reducedMotion, scheduleDraw]);

  if (reducedMotion) {
    return (
      <section className="relative w-full">
        <div
          className="relative w-full h-screen overflow-hidden bg-[#292A27]"
          style={{ height: "100svh" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getFramePath(0)}
            alt="Boy and cat revealing BriefReady on a smartphone"
            className="h-full w-full object-cover object-[50%_38%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#292A27]/85 via-[#292A27]/20 to-[#292A27]/35"
          />
          <div className="absolute inset-x-5 sm:inset-x-10 bottom-10 max-w-3xl">
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#FFFDF9] leading-[1.06]">
              Turn Vague Requests.
              <br />
              Keep the{" "}
              <span className="font-editorial italic text-[#D98262]">
                Clarity.
              </span>
            </h1>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={pinWrapperRef}
      aria-label="BriefReady full-screen scroll animation"
      aria-busy={!isFrameReady}
      className="relative w-full h-screen max-w-full overflow-hidden bg-[#292A27]"
      style={{ height: "100svh" }}
    >
      {/* First-frame fallback shown immediately while frame 0 bitmap decodes */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={fallbackImgRef}
        src={getFramePath(0)}
        alt="Boy and cat revealing BriefReady on a smartphone"
        loading="eager"
        decoding="async"
        onLoad={() => setIsFrameReady(true)}
        onError={() => setIsFrameReady(true)}
        className="absolute inset-0 h-full w-full object-cover object-[50%_38%] transition-opacity duration-150"
      />

      {!isFrameReady && (
        <div
          role="status"
          className="absolute inset-0 z-30 flex items-center justify-center p-5 pointer-events-none"
        >
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-[#E8D8C3]/70 bg-[#292A27]/75 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#FFFDF9] shadow-lg backdrop-blur-sm">
            <LoaderCircle className="h-4 w-4 shrink-0 motion-safe:animate-spin motion-reduce:animate-none" />
            Preparing the visual experience…
          </div>
        </div>
      )}

      {/* Full-viewport edge-to-edge Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Interactive scroll animation of boy and cat revealing BriefReady"
        className="absolute inset-0 h-full w-full block"
      />

      {/* Gradient scrim for readable text overlays */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#292A27]/85 via-[#292A27]/15 to-[#292A27]/35 pointer-events-none"
      />

      {/* Top-left stage pill positioned cleanly below the fixed 64px header */}
      <div className="absolute top-20 left-5 sm:left-10 z-20 flex items-center gap-2 rounded-full bg-[#F8F0E3]/90 backdrop-blur-sm px-3.5 py-1.5 text-xs font-semibold text-[#292A27] border border-[#E8D8C3]">
        <span className="h-2 w-2 rounded-full bg-[#B9512D]" />
        <span>BriefReady</span>
        <span ref={stageBadgeRef} className="text-[#5C5952]">
          · Intro
        </span>
      </div>

      {/* Intro Headline Overlay */}
      <div
        ref={introOverlayRef}
        className="absolute inset-x-5 sm:inset-x-10 bottom-20 sm:bottom-24 z-20 transition-[opacity,transform] duration-300 ease-out pointer-events-none"
      >
        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#FFFDF9] leading-[1.06] max-w-3xl">
          Turn Vague Requests.
          <br />
          Keep the{" "}
          <span className="font-editorial italic text-[#D98262]">
            Clarity.
          </span>
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#F8F0E3]/90 max-w-xl">
          Scroll to watch how one pasted message becomes an evidence-backed
          project brief.
        </p>
      </div>

      {/* Scroll-Revealed Text Stages (01..04) */}
      {SCROLL_LINES.map((item, idx) => (
        <div
          key={item.step}
          ref={(el) => {
            lineOverlayRefs.current[idx] = el;
          }}
          style={{ opacity: 0, transform: "translateY(20px)" }}
          className="absolute inset-x-5 sm:inset-x-10 bottom-20 sm:bottom-24 z-20 transition-[opacity,transform] duration-300 ease-out pointer-events-none"
        >
          <span className="inline-flex items-center rounded-full bg-[#B9512D] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#FFFDF9]">
            {item.step} / 04
          </span>
          <h2 className="mt-3 text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#FFFDF9] leading-tight max-w-3xl">
            {item.text}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#F8F0E3]/90 max-w-xl">
            {item.sub}
          </p>
        </div>
      ))}

      {/* Bottom Progress Bar & Quick CTA */}
      <div className="absolute inset-x-5 sm:inset-x-10 bottom-5 sm:bottom-7 z-20 flex items-center justify-between gap-4">
        <div className="flex-1 flex items-center gap-3">
          <div className="h-1.5 flex-1 max-w-xs rounded-full bg-[#F8F0E3]/30 overflow-hidden">
            <div
              ref={progressBarRef}
              className="h-full rounded-full bg-[#B9512D]"
              style={{ width: "2%" }}
            />
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[#F8F0E3]/90">
            <ArrowDown className="h-3.5 w-3.5 text-[#D98262]" />
            <span ref={scrollHintRef}>Scroll to scrub</span>
          </span>
        </div>

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#B9512D] px-5 py-2 text-xs sm:text-sm font-semibold text-[#FFFDF9] shadow-sm hover:bg-[#A04222] transition-colors"
        >
          Get Started
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
