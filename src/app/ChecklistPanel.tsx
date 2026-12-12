'use client'

import { useState } from 'react'
import { Check, Copy, Plus, Trash2 } from 'lucide-react'
import type { ChecklistItem } from '@/src/engine'
import { checklistToText, copyTextWithFallback } from './helpers'

interface ChecklistPanelProps {
  items: readonly ChecklistItem[]
  onToggle: (id: string, done: boolean) => void
  onEdit: (id: string, text: string) => void
  onDelete: (id: string) => void
  onAdd: (text: string) => void
}

export function ChecklistPanel({
  items,
  onToggle,
  onEdit,
  onDelete,
  onAdd,
}: ChecklistPanelProps) {
  const [draft, setDraft] = useState('')
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  const handleCopy = async () => {
    const ok = await copyTextWithFallback(checklistToText(items))
    setCopyStatus(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopyStatus('idle'), 1800)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onAdd(trimmed)
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#111314]/70">
          Deliverables from confirmed details. Unconfirmed items stay TBC.
        </p>
        <button
          type="button"
          onClick={handleCopy}
          className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-[#111314] px-5 py-2 text-xs font-semibold text-[#111314]"
        >
          {copyStatus === 'copied' ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copyStatus === 'copied'
              ? 'Checklist copied'
              : copyStatus === 'failed'
                ? 'Copy failed'
                : 'Copy checklist'}
          </span>
        </button>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#111314]/30 p-6 text-sm text-[#111314]/75">
          No checklist items yet. Add one below.
        </p>
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#111314]/15 bg-white px-3 py-2 sm:flex-nowrap sm:px-4"
            >
              <label className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={(e) => onToggle(item.id, e.target.checked)}
                  aria-label={`Mark "${item.text}" as done`}
                  className="size-5 accent-[#3D5A45]"
                />
              </label>

              <input
                type="text"
                aria-label="Checklist deliverable"
                value={item.text}
                onChange={(e) => onEdit(item.id, e.target.value)}
                className={`min-h-[44px] min-w-0 flex-1 bg-transparent px-1 text-sm text-[#111314] ${
                  item.done ? 'line-through opacity-55' : ''
                } ${item.tbc ? 'italic text-[#111314]/75' : ''}`}
              />

              {item.tbc && (
                <span className="shrink-0 rounded-full border border-[#2B5E5B]/35 bg-[#FBF7EE] px-2.5 py-0.5 text-xs font-semibold text-[#2B5E5B]">
                  TBC
                </span>
              )}
              {item.source === 'client_reply' && (
                <span className="shrink-0 rounded-full bg-[#3D5A45]/15 px-2.5 py-0.5 text-xs font-semibold text-[#3D5A45]">
                  From reply
                </span>
              )}
              {item.source === 'manual' && (
                <span className="shrink-0 rounded-full border border-[#111314]/20 bg-[#FBF7EE] px-2.5 py-0.5 text-xs font-semibold text-[#111314]">
                  Edited by you
                </span>
              )}

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete "${item.text}"`}
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE]"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="add-checklist-input" className="sr-only">
          Add checklist item
        </label>
        <input
          id="add-checklist-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a deliverable"
          className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#111314]/25 bg-white px-4 text-sm text-[#111314]"
        />
        <button
          type="submit"
          disabled={draft.trim().length === 0}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#111314] px-5 text-xs font-semibold text-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add item</span>
        </button>
      </form>
    </div>
  )
}
