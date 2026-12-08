'use client'

import { ChevronDown, ChevronUp, X } from 'lucide-react'
import type { Priority, Question } from '@/lib/analyze'
import { cn } from '@/lib/utils'
import { CopyButton } from './copy-button'

const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-foreground text-background',
  medium: 'bg-secondary text-secondary-foreground',
  low: 'bg-muted text-foreground',
}

function move<T>(list: T[], index: number, delta: number) {
  const next = [...list]
  const [item] = next.splice(index, 1)
  next.splice(index + delta, 0, item)
  return next
}

export function questionsToText(questions: Question[]) {
  return ['Hi! Before we start, could you help us with a few details?', '', ...questions.map((q, i) => `${i + 1}. ${q.text}`)].join('\n')
}

export function QuestionsList({ questions, onChange }: { questions: Question[]; onChange: (q: Question[]) => void }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm leading-relaxed text-muted-foreground">Ordered by priority. Edit, reorder or remove, then send.</p>
        <CopyButton getText={() => questionsToText(questions)} label="Copy questions" />
      </div>
      {questions.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          No open questions — the request covers every key decision.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {questions.map((q, idx) => (
            <li key={q.id} className="flex gap-3 rounded-xl bg-card p-4">
              <span className="font-display text-lg font-bold leading-none text-muted-foreground" aria-hidden="true">
                {idx + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold uppercase tracking-wide', PRIORITY_STYLE[q.priority])}>
                    {q.priority}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">{q.reason}</span>
                </div>
                <textarea
                  value={q.text}
                  onChange={(e) => onChange(questions.map((x) => (x.id === q.id ? { ...x, text: e.target.value } : x)))}
                  rows={2}
                  aria-label={`Question ${idx + 1}`}
                  className="w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-ring"
                />
              </div>
              <div className="flex flex-col gap-1 self-start">
                <button
                  type="button"
                  onClick={() => onChange(move(questions, idx, -1))}
                  disabled={idx === 0}
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  aria-label={`Move question ${idx + 1} up`}
                >
                  <ChevronUp className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(questions.filter((x) => x.id !== q.id))}
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove question ${idx + 1}`}
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(move(questions, idx, 1))}
                  disabled={idx === questions.length - 1}
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                  aria-label={`Move question ${idx + 1} down`}
                >
                  <ChevronDown className="size-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
