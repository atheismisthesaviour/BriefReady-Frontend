import type { Analysis } from '@/lib/analyze'

type Mark = { start: number; end: number; kind: 'confirmed' | 'unclear' | 'vague' | 'excluded' }

const MARK_CLASS: Record<Mark['kind'], string> = {
  excluded: 'rounded-sm bg-muted text-muted-foreground line-through decoration-foreground decoration-2',
  confirmed: 'rounded-sm bg-confirmed/15 text-foreground underline decoration-confirmed decoration-2 underline-offset-4',
  unclear: 'rounded-sm bg-unclear/20 text-foreground',
  vague: 'rounded-sm bg-unclear/20 text-foreground underline decoration-unclear decoration-wavy underline-offset-4',
}

function buildMarks(analysis: Analysis): Mark[] {
  const marks: Mark[] = []
  for (const v of analysis.vague) marks.push({ ...v.citation, kind: 'vague' })
  for (const i of analysis.items) {
    if (!i.citation || i.status === 'missing') continue
    marks.push({ start: i.citation.start, end: i.citation.end, kind: i.status })
  }
  marks.sort((a, b) => a.start - b.start || b.end - a.end)
  const result: Mark[] = []
  for (const m of marks) {
    const last = result[result.length - 1]
    if (last && m.start < last.end) continue
    result.push(m)
  }
  return result
}

export function OriginalRequest({ text, analysis }: { text: string; analysis: Analysis }) {
  const marks = buildMarks(analysis)
  const parts: React.ReactNode[] = []
  let cursor = 0
  marks.forEach((m, idx) => {
    if (m.start > cursor) parts.push(text.slice(cursor, m.start))
    parts.push(
      <mark key={idx} className={MARK_CLASS[m.kind]}>
        {text.slice(m.start, m.end)}
      </mark>,
    )
    cursor = m.end
  })
  parts.push(text.slice(cursor))

  return (
    <section aria-labelledby="original-heading" className="flex flex-col gap-4 rounded-2xl bg-card p-6">
      <div className="flex items-center justify-between gap-4">
        <h3 id="original-heading" className="font-display text-lg font-bold">
          Original request
        </h3>
        <span className="text-xs text-muted-foreground">Quoted verbatim</span>
      </div>
      <blockquote className="whitespace-pre-wrap border-l-4 border-foreground pl-4 text-base leading-relaxed">
        {parts}
      </blockquote>
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground" aria-label="Highlight legend">
        <li className="flex items-center gap-2">
          <span className="h-0.5 w-4 bg-confirmed" aria-hidden="true" /> Confirmed phrase
        </li>
        <li className="flex items-center gap-2">
          <span className="h-3 w-4 rounded-sm bg-unclear/30" aria-hidden="true" /> Unclear phrase
        </li>
        <li className="flex items-center gap-2">
          <span className="text-unclear" aria-hidden="true">
            ~~
          </span>{' '}
          Vague term
        </li>
        <li className="flex items-center gap-2">
          <span className="line-through decoration-foreground decoration-2" aria-hidden="true">
            ab
          </span>{' '}
          Not requested
        </li>
      </ul>
    </section>
  )
}
