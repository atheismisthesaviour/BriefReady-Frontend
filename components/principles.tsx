import { EyeOff, KeyRound, ServerOff, UserCheck } from 'lucide-react'

const PRINCIPLES = [
  {
    icon: EyeOff,
    title: 'Privacy',
    body: 'The analysis runs in your browser. Optional AI suggestions only ever see the project type and our own labels — no names, numbers or amounts.',
  },
  {
    icon: ServerOff,
    title: 'No storage',
    body: 'No client messages are stored and no account is needed. Close the page and the message is gone.',
  },
  {
    icon: KeyRound,
    title: 'Security',
    body: 'Any AI service key stays on the server, never in the web page.',
  },
  {
    icon: UserCheck,
    title: 'Human oversight',
    body: 'You see and edit everything. AI ideas are labelled Suggested and never enter the brief automatically.',
  },
]

export function Principles() {
  return (
    <section id="principles" aria-labelledby="principles-heading">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-20">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">Responsible by design</p>
          <h2
            id="principles-heading"
            className="text-balance font-display text-4xl font-extrabold tracking-tight md:text-5xl"
          >
            Built to be checked, not just to sound right.
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PRINCIPLES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex flex-col gap-3 rounded-2xl bg-card p-6">
              <Icon className="size-6 text-primary" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
