import Image from 'next/image'
import { ArrowDown } from 'lucide-react'

export function Hero() {
  return (
    <header className="relative flex min-h-svh flex-col overflow-hidden bg-hero text-primary-foreground">
      <div className="order-last mt-auto overflow-hidden lg:absolute lg:inset-0 lg:order-none lg:mt-0">
        <Image
          src="/images/hero.jpeg"
          alt="Illustration of a kid in round glasses sitting on a concrete ledge next to a big black cat, both looking up thoughtfully"
          width={1308}
          height={736}
          priority
          sizes="(min-width: 1024px) 100vw, 220vw"
          className="relative left-1/2 h-auto w-[220%] max-w-none -translate-x-1/2 sm:w-[160%] lg:left-0 lg:h-full lg:w-full lg:translate-x-0 lg:object-cover lg:object-bottom"
        />
      </div>

      <nav className="relative z-10 flex w-full items-center justify-between px-6 py-5 lg:px-12">
        <a href="#" className="font-display text-xl font-bold tracking-tight">
          BriefReady
        </a>
        <div className="flex items-center gap-6 text-sm font-medium">
          <a href="#problem" className="hidden hover:underline md:inline">
            Problem
          </a>
          <a href="#how" className="hidden hover:underline sm:inline">
            How it works
          </a>
          <a href="#principles" className="hidden hover:underline md:inline">
            Privacy
          </a>
          <a href="#team" className="hidden hover:underline md:inline">
            Team
          </a>
          <a
            href="#tool"
            className="rounded-full bg-foreground px-4 py-2 text-background transition-opacity hover:opacity-90"
          >
            Try it
          </a>
        </div>
      </nav>

      <div className="relative z-10 flex w-full flex-col gap-8 px-6 pb-8 pt-4 lg:flex-1 lg:flex-row lg:items-start lg:justify-between lg:px-12 lg:pb-0 lg:pt-8">
        <div className="flex flex-col items-start gap-5 lg:w-[34%]">
          <p className="rounded-full border border-foreground/30 px-3 py-1 text-xs font-medium uppercase tracking-widest">
            Before you build, ask
          </p>
          <h1 className="text-balance font-display text-5xl font-extrabold leading-none tracking-tight xl:text-7xl lg:text-6xl">
            {'"Build a modern website quickly."'}
            <span className="sr-only"> Okay — but what does that mean?</span>
          </h1>
        </div>

        <div className="flex flex-col items-start gap-5 lg:w-[29%] lg:pt-14">
          <p
            aria-hidden="true"
            className="text-balance font-display text-4xl font-extrabold leading-none tracking-tight text-secondary xl:text-5xl"
          >
            Okay — but what does that mean?
          </p>
          <p className="text-pretty text-base leading-relaxed">
            Paste a client request. BriefReady pulls out what&apos;s confirmed, flags what&apos;s vague, and lists
            what&apos;s missing — so nobody silently guesses.
          </p>
          <a
            href="#tool"
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
          >
            Review a request
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  )
}
