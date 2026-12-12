'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, RotateCcw, X } from 'lucide-react'
import { VAGUE_WORDS, WEBSITE_CHECKLIST } from '@/src/engine'
import type { ChecklistId, VagueWordEntry } from '@/src/engine'

interface VagueWordsPanelProps {
  vagueWords: readonly VagueWordEntry[]
  onChange: (next: VagueWordEntry[]) => void
}

export function VagueWordsPanel({ vagueWords, onChange }: VagueWordsPanelProps) {
  const [open, setOpen] = useState(false)
  const [term, setTerm] = useState('')
  const [checklistId, setChecklistId] = useState<ChecklistId>('style')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = term.trim().toLowerCase()
    if (!clean) return
    if (vagueWords.some((v) => v.term.toLowerCase() === clean)) {
      setTerm('')
      return
    }
    const entry: VagueWordEntry = {
      term: clean,
      checklistId,
      question: `What specifically do you mean by "${clean}"?`,
      note: `"${clean}" is flagged as vague.`,
    }
    onChange([...vagueWords, entry])
    setTerm('')
  }

  return (
    <div className="rounded-2xl border border-[#111314]/15 bg-white">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-2 text-left text-xs font-semibold text-[#111314]"
      >
        <span>Vague words ({vagueWords.length}) — in memory only</span>
        {open ? (
          <ChevronUp className="size-4 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="flex flex-col gap-3 border-t border-[#111314]/10 p-4">
          <ul className="flex flex-wrap gap-2">
            {vagueWords.map((v) => (
              <li
                key={v.term}
                className="inline-flex items-center gap-1 rounded-full border border-[#111314]/20 bg-[#FBF7EE] pl-3 pr-1 text-xs font-medium text-[#111314]"
              >
                <span>{v.term}</span>
                <button
                  type="button"
                  onClick={() => onChange(vagueWords.filter((item) => item.term !== v.term))}
                  aria-label={`Remove vague word "${v.term}"`}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-[#111314]/70 hover:text-[#111314]"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="vague-word-input" className="sr-only">
              Add vague word
            </label>
            <input
              id="vague-word-input"
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Add word (e.g. trendy)"
              className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-4 text-sm text-[#111314]"
            />
            <select
              aria-label="Target checklist item"
              value={checklistId}
              onChange={(e) => setChecklistId(e.target.value as ChecklistId)}
              className="min-h-[44px] rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-3 text-xs font-semibold text-[#111314]"
            >
              {WEBSITE_CHECKLIST.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={term.trim().length === 0}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full bg-[#111314] px-4 text-xs font-semibold text-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add</span>
            </button>
            <button
              type="button"
              onClick={() => onChange([...VAGUE_WORDS])}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full border border-[#111314]/25 px-4 text-xs font-semibold text-[#111314]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
