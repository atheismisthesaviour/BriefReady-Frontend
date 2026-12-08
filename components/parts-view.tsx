import type { Polarity, SentencePart } from '@/lib/analyze'
import { cn } from '@/lib/utils'

const POLARITY: Record<Polarity, { label: string; className: string }> = {
  request: { label: 'Request', className: 'bg-confirmed text-confirmed-foreground' },
  refusal: { label: 'Refusal', className: 'bg-foreground text-background' },
  doubt: { label: 'Doubt', className: 'bg-unclear text-unclear-foreground' },
  neutral: { label: 'Neutral', className: 'border text-muted-foreground' },
}

export function PartsView({ parts }: { parts: SentencePart[] }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        The message is split at commas and at &ldquo;but&rdquo;, &ldquo;and&rdquo;, &ldquo;or&rdquo;. Each part is read on
        its own. A refusal carries forward through a list until &ldquo;but&rdquo; resets it.
      </p>
      <ol className="flex flex-col gap-2">
        {parts.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 rounded-xl bg-card p-4 sm:flex-row sm:items-center sm:gap-4">
            <span
              className={cn(
                'inline-flex w-fit shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide sm:w-24 sm:justify-center',
                POLARITY[p.polarity].className,
              )}
            >
              {POLARITY[p.polarity].label}
            </span>
            <q className="flex-1 text-sm leading-relaxed">{p.text}</q>
            <span className="text-xs text-muted-foreground">
              {p.inherited ? 'carried from earlier refusal' : p.signal ? `signal: "${p.signal}"` : 'no signal word'}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
