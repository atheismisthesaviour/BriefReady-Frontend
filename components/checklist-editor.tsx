'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { ChecklistItem } from '@/lib/analyze'
import { cn } from '@/lib/utils'

export function ChecklistEditor({ items, onChange }: { items: ChecklistItem[]; onChange: (items: ChecklistItem[]) => void }) {
  const [draft, setDraft] = useState('')

  function patch(id: string, p: Partial<ChecklistItem>) {
    onChange(items.map((i) => (i.id === id ? { ...i, ...p } : i)))
  }

  function add() {
    const text = draft.trim()
    if (!text) return
    onChange([...items, { id: `c${Date.now()}`, text, done: false, tbc: false }])
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Deliverables come from confirmed pages and features. Rows marked TBC are placeholders until the client decides.
      </p>
      {items.length === 0 && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">No deliverables yet. Add one below.</p>
      )}
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 rounded-xl bg-card px-4 py-3">
            <input
              type="checkbox"
              checked={i.done}
              onChange={(e) => patch(i.id, { done: e.target.checked })}
              aria-label={`Mark "${i.text}" as done`}
              className="size-4 shrink-0 accent-secondary"
            />
            <input
              value={i.text}
              onChange={(e) => patch(i.id, { text: e.target.value, tbc: false })}
              aria-label="Deliverable"
              className={cn(
                'min-w-0 flex-1 bg-transparent text-sm focus-visible:outline-none',
                i.done && 'text-muted-foreground line-through',
                i.tbc && 'italic text-muted-foreground',
              )}
            />
            {i.tbc && <span className="shrink-0 rounded-full bg-unclear/20 px-2 py-0.5 text-xs font-semibold">TBC</span>}
            <button
              type="button"
              onClick={() => onChange(items.filter((x) => x.id !== i.id))}
              className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={`Remove "${i.text}"`}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
        className="flex gap-2"
      >
        <label htmlFor="new-deliverable" className="sr-only">
          New deliverable
        </label>
        <input
          id="new-deliverable"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a deliverable"
          className="min-w-0 flex-1 rounded-full border bg-card px-4 py-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-full bg-secondary px-4 py-2 text-sm font-semibold text-secondary-foreground hover:opacity-90"
        >
          <Plus className="size-4" aria-hidden="true" /> Add
        </button>
      </form>
    </div>
  )
}
