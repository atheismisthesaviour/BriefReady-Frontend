import Image from 'next/image'
import { ArrowDown } from 'lucide-react'

export function Hero() {
  return (
    <header className="relative flex min-h-svh flex-col overflow-hidden bg-primary text-primary-foreground">
      <nav className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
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

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-6 pt-8 text-center md:pt-12">
        <p className="rounded-full border border-foreground/30 px-3 py-1 text-xs font-medium uppercase tracking-widest">
          Before you build, ask
        </p>
        <h1 className="max-w-4xl text-balance font-display text-5xl font-extrabold leading-none tracking-tight md:text-7xl">
          {'"Build a modern website quickly."'}
          <span className="block text-secondary">Okay — but what does that mean?</span>
        </h1>
        <p className="max-w-xl text-pretty text-base leading-relaxed md:text-lg">
          Paste a client request. BriefReady pulls out what&apos;s confirmed, flags what&apos;s vague, and lists what&apos;s
          missing — so nobody silently guesses.
        </p>
        <a
          href="#tool"
          className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition-transform hover:-translate-y-0.5"
        >
          Review a request
          <ArrowDown className="size-4" aria-hidden="true" />
        </a>
      </div>

      <div className="relative mt-auto w-full">
        <Image
          src="/images/hero.jpeg"
          alt="Illustration of a kid in round glasses sitting on a concrete ledge next to a big black cat, both looking up thoughtfully"
          width={1308}
          height={736}
          priority
          className="mx-auto h-auto w-full max-w-[1600px] object-cover"
          sizes="100vw"
        />
      </div>
    </header>
  )
}
