'use client'

import { TBC, type BriefField } from '@/lib/analyze'
import { cn } from '@/lib/utils'

export function BriefEditor({ brief, onChange }: { brief: BriefField[]; onChange: (brief: BriefField[]) => void }) {
  function update(key: string, value: string) {
    onChange(brief.map((f) => (f.key === key ? { ...f, value } : f)))
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Filled only from confirmed details. Anything else says <strong className="text-foreground">{TBC}</strong> — edit
        once the client answers.
      </p>
      <dl className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {brief.map((f) => {
          const pending = f.value.trim() === TBC || f.value.trim() === ''
          return (
            <div key={f.key} className="flex flex-col gap-2 rounded-xl bg-card p-4">
              <dt className="flex items-center justify-between gap-2">
                <label htmlFor={`brief-${f.key}`} className="text-sm font-semibold">
                  {f.label}
                </label>
                {pending && <span className="text-xs font-medium text-unclear">Needs answer</span>}
              </dt>
              <dd>
                <textarea
                  id={`brief-${f.key}`}
                  value={f.value}
                  onChange={(e) => update(f.key, e.target.value)}
                  rows={2}
                  className={cn(
                    'w-full resize-y rounded-lg border bg-background px-3 py-2 text-sm leading-relaxed focus-visible:outline-2 focus-visible:outline-ring',
                    pending && 'italic text-muted-foreground',
                  )}
                />
              </dd>
            </div>
          )
        })}
      </dl>
    </div>
  )
}
