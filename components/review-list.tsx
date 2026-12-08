import type { Analysis, Status } from '@/lib/analyze'
import { ShieldCheck } from 'lucide-react'
import { StatusBadge } from './status-badge'

const GROUPS: { status: Status; title: string; hint: string }[] = [
  { status: 'confirmed', title: 'Confirmed', hint: 'Stated explicitly in the request.' },
  { status: 'unclear', title: 'Unclear', hint: 'Mentioned, but open to interpretation.' },
  { status: 'missing', title: 'Missing', hint: 'Important decisions the request does not settle.' },
  { status: 'excluded', title: 'Not requested', hint: 'The client said no — kept out of scope.' },
]

export function ReviewList({ analysis }: { analysis: Analysis }) {
  const { quoteCheck } = analysis
  return (
    <div className="flex flex-col gap-8">
      <div className="flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-confirmed" aria-hidden="true" />
        <p>
          <strong>Quote check:</strong> {quoteCheck.passed} of {quoteCheck.checked} confirmed point
          {quoteCheck.checked === 1 ? '' : 's'} found word for word in the original message.
          {quoteCheck.downgraded.length > 0
            ? ` ${quoteCheck.downgraded.length} downgraded to Unclear.`
            : ' Nothing was invented.'}
        </p>
      </div>
      {GROUPS.map((g) => {
        const items = analysis.items.filter((i) => i.status === g.status)
        if (g.status === 'excluded' && items.length === 0) return null
        return (
          <section key={g.status} aria-labelledby={`group-${g.status}`} className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <h4 id={`group-${g.status}`} className="font-display text-base font-bold">
                {g.title} <span className="font-sans text-sm font-normal text-muted-foreground">({items.length})</span>
              </h4>
              <p className="text-xs text-muted-foreground">{g.hint}</p>
            </div>
            {items.length === 0 ? (
              <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Nothing here.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {items.map((i) => (
                  <li key={i.id} className="flex flex-col gap-2 rounded-xl bg-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={i.status} />
                      <span className="text-sm font-semibold">{i.category}</span>
                      {i.value && (i.status === 'confirmed' || i.status === 'excluded') && (
                        <span className="text-sm text-muted-foreground">— {i.value}</span>
                      )}
                    </div>
                    {i.quote && (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        <span className="sr-only">Quote: </span>
                        <q className="italic text-foreground">{i.quote}</q>
                      </p>
                    )}
                    <p className="text-sm leading-relaxed">{i.note}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )
      })}

      {analysis.vague.length > 0 && (
        <section aria-labelledby="group-vague" className="flex flex-col gap-3">
          <h4 id="group-vague" className="font-display text-base font-bold">
            Vague terms <span className="font-sans text-sm font-normal text-muted-foreground">({analysis.vague.length})</span>
          </h4>
          <ul className="flex flex-wrap gap-2">
            {analysis.vague.map((v) => (
              <li key={v.term} className="flex max-w-full flex-col gap-1 rounded-xl bg-card p-3 text-sm sm:max-w-xs">
                <span className="font-semibold text-foreground underline decoration-unclear decoration-wavy underline-offset-4">
                  {v.term}
                </span>
                {v.expanded && <span className="text-xs text-muted-foreground">Short for: {v.expanded}</span>}
                <span className="leading-relaxed text-muted-foreground">{v.ask}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
