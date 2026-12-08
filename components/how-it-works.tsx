import { StatusBadge } from './status-badge'

const STEPS = [
  { title: 'Paste', body: 'Drop in the request exactly as it arrived — chat message, email, voice-note transcript.' },
  { title: 'Review', body: 'Every requirement is labelled and cited back to the client’s own words. Vague terms get flagged.' },
  { title: 'Send', body: 'Edit the brief and checklist, then copy a prioritised list of questions straight to the client.' },
]

export function HowItWorks() {
  return (
    <section id="how" aria-labelledby="how-heading" className="bg-secondary text-secondary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-20">
        <div className="flex flex-col gap-3">
          <h2 id="how-heading" className="text-balance font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Facts stay facts. Guesses become questions.
          </h2>
          <p className="max-w-2xl text-pretty leading-relaxed opacity-85">
            BriefReady never fills a gap with an assumption. If the client didn&apos;t say it, the brief says{' '}
            <em>To be confirmed</em>.
          </p>
        </div>

        <ol className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex flex-col gap-3 border-t border-secondary-foreground/30 pt-6">
              <span className="text-sm font-medium opacity-70">Step {i + 1}</span>
              <h3 className="font-display text-2xl font-bold">{s.title}</h3>
              <p className="leading-relaxed opacity-85">{s.body}</p>
            </li>
          ))}
        </ol>

        <div className="flex flex-col gap-4 rounded-2xl bg-background p-6 text-foreground md:flex-row md:items-center md:gap-8">
          <p className="font-display text-lg font-bold md:w-48">Four labels, no grey area</p>
          <ul className="grid flex-1 grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <li className="flex flex-1 items-start gap-3">
              <StatusBadge status="confirmed" />
              <span className="leading-relaxed">Explicitly stated, with the phrase quoted.</span>
            </li>
            <li className="flex flex-1 items-start gap-3">
              <StatusBadge status="unclear" />
              <span className="leading-relaxed">Mentioned but vague — like “modern” or “ASAP”.</span>
            </li>
            <li className="flex flex-1 items-start gap-3">
              <StatusBadge status="missing" />
              <span className="leading-relaxed">A key decision nobody has made yet.</span>
            </li>
            <li className="flex flex-1 items-start gap-3">
              <StatusBadge status="excluded" />
              <span className="leading-relaxed">The client said no — kept out of scope.</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
