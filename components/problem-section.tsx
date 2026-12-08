export function ProblemSection() {
  return (
    <section id="problem" aria-labelledby="problem-heading" className="border-b">
      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-20 md:flex-row md:items-end md:gap-16">
        <div className="flex flex-col gap-4 md:w-1/2">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">The problem</p>
          <h2 id="problem-heading" className="text-balance font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Half a sentence from a client. A whole project of guesses.
          </h2>
          <p className="text-pretty leading-relaxed text-muted-foreground">
            Requests arrive as short chat messages. Words like &ldquo;modern&rdquo; or &ldquo;quickly&rdquo; mean
            different things to different people, and important decisions are never mentioned. The gaps get filled
            with assumptions, and the misunderstanding surfaces only after work has started.
          </p>
        </div>

        <figure className="flex flex-col gap-3 rounded-2xl bg-primary p-8 text-primary-foreground md:w-1/2">
          <p className="font-display text-7xl font-extrabold leading-none tracking-tight md:text-8xl">36.1%</p>
          <figcaption className="flex flex-col gap-3">
            <span className="text-lg font-semibold leading-snug">
              of freelancers named unclear scope as their top challenge.
            </span>
            <a
              href="https://selfemployed.com/news/ihire-freelance-economy-trends-2026"
              target="_blank"
              rel="noreferrer"
              className="text-sm underline underline-offset-4 opacity-85 hover:opacity-100"
            >
              iHire freelance economy report, via SelfEmployed.com
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
