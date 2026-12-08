const TEAM = [
  { initials: 'SC', name: 'Srijan Chatterjee', role: 'Team Leader · Research & Presentation', focus: 'Leads research and evidence, coordinates the team and submissions.' },
  { initials: 'MM', name: 'Misba Miraj', role: 'Backend Developer', focus: 'Analysis engine: sentence-part rules, quote check, checklists.' },
  { initials: 'AS', name: 'Anisha Saha', role: 'Backend Developer', focus: 'Analysis engine and the optional AI-suggestion service.' },
  { initials: 'DG', name: 'Divye Garg', role: 'UI/UX Designer', focus: 'Side-by-side review screen, Unclear highlighting, editing flow.' },
  { initials: 'D', name: 'Dheer', role: 'Frontend Developer', focus: 'Paste input, review view, editing and copy buttons.' },
  { initials: 'AG', name: 'Amrita Ghorai', role: 'Research & Presentation', focus: 'Checklists, vague-word list, sample requests and the presentation.' },
]

export function TeamSection() {
  return (
    <section id="team" aria-labelledby="team-heading" className="border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-12 px-6 py-20">
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">NIT Durgapur · 6 members</p>
          <h2 id="team-heading" className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">
            Team DeCoders
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {TEAM.map((m) => (
            <li key={m.name} className="flex items-start gap-4">
              <span
                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
                aria-hidden="true"
              >
                {m.initials}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-semibold">{m.name}</h3>
                <p className="text-sm font-medium text-foreground/80">{m.role}</p>
                <p className="text-sm leading-relaxed text-muted-foreground">{m.focus}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
