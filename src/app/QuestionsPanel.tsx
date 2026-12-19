'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, Copy, Plus, Trash2, X } from 'lucide-react'
import type { Priority, Question } from '@/src/engine'
import type { SuggestedQuestionItem } from './suggest-payload'
import { copyTextWithFallback, questionsToText } from './helpers'

interface QuestionsPanelProps {
  questions: readonly Question[]
  suggestedQuestions: readonly SuggestedQuestionItem[]
  suggestError: string | null
  onAddSuggestedQuestion: (suggestion: SuggestedQuestionItem) => void
  onDismissSuggestedQuestion: (id: string) => void
  onUpdateQuestion: (id: string, patch: Partial<Pick<Question, 'text' | 'answer'>>) => void
  onApplyReply: (question: Question, answer: string) => void
  onMoveQuestion: (index: number, delta: -1 | 1) => void
  onDeleteQuestion: (id: string) => void
  onAddQuestion: (text: string, priority: Priority) => void
}

const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-[#EB5D33] text-[#111314] border border-[#111314]/20',
  medium: 'bg-[#2B5E5B] text-[#FBF7EE] border border-[#2B5E5B]',
  low: 'bg-[#FBF7EE] text-[#111314] border border-[#111314]/30',
}

export function QuestionsPanel({
  questions,
  suggestedQuestions,
  suggestError,
  onAddSuggestedQuestion,
  onDismissSuggestedQuestion,
  onUpdateQuestion,
  onApplyReply,
  onMoveQuestion,
  onDeleteQuestion,
  onAddQuestion,
}: QuestionsPanelProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [draft, setDraft] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')

  const handleCopy = async () => {
    const text = questionsToText(questions)
    if (!text) return
    const ok = await copyTextWithFallback(text)
    setCopyStatus(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopyStatus('idle'), 1800)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    onAddQuestion(trimmed, priority)
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#111314]/70">
          Send questions manually. Optional AI sees only project type and checklist labels.
        </p>
        <button
          type="button"
          onClick={handleCopy}
          disabled={questions.length === 0}
          className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-[#111314] px-5 py-2 text-xs font-semibold text-[#111314] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copyStatus === 'copied' ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copyStatus === 'copied'
              ? 'Questions copied'
              : copyStatus === 'failed'
                ? 'Copy failed'
                : 'Copy questions'}
          </span>
        </button>
      </div>

      {suggestError && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[#111314]/20 bg-white px-4 py-3 text-xs font-medium text-[#111314]"
        >
          {suggestError}
        </div>
      )}

      {suggestedQuestions.length > 0 && (
        <section
          aria-label="Suggested questions"
          className="flex flex-col gap-3 rounded-2xl border border-[#111314]/20 bg-[#FBF7EE] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#111314]">
              Suggested questions
            </h2>
            <span className="text-[11px] font-medium text-[#111314]/65">
              Review and add to include in your list
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {suggestedQuestions.map((s, idx) => (
              <li
                key={s.id}
                className="flex flex-col gap-3 rounded-xl border border-[#111314]/15 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${PRIORITY_STYLE[s.priority]}`}
                    >
                      {s.priority}
                    </span>
                    <span className="rounded-full border border-[#2B5E5B]/30 bg-[#2B5E5B]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2B5E5B]">
                      Suggested
                    </span>
                  </div>
                  <p className="text-sm text-[#111314]">{s.text}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onAddSuggestedQuestion(s)}
                    aria-label={`Add suggested question ${idx + 1}`}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#111314] px-4 text-xs font-semibold text-[#FBF7EE]"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDismissSuggestedQuestion(s.id)}
                    aria-label={`Dismiss suggested question ${idx + 1}`}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/20 text-[#111314] hover:bg-[#FBF7EE]"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {questions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#111314]/30 p-6 text-sm text-[#111314]/75">
          No open questions.
        </p>
      ) : (
        <ol className="flex flex-col gap-3">
          {questions.map((q, idx) => {
            const answerValue = q.answer ?? ''
            return (
              <li
                key={q.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#111314]/15 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-[#111314]/60">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${PRIORITY_STYLE[q.priority]}`}
                    >
                      {q.priority}
                    </span>
                    {q.origin === 'manual' && (
                      <span className="rounded-full border border-[#111314]/20 bg-[#FBF7EE] px-2.5 py-0.5 text-xs font-semibold text-[#111314]">
                        Edited by you
                      </span>
                    )}
                    {q.origin === 'suggested' && (
                      <span className="rounded-full border border-[#2B5E5B]/30 bg-[#2B5E5B]/10 px-2.5 py-0.5 text-xs font-semibold text-[#2B5E5B]">
                        Suggested
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMoveQuestion(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move question ${idx + 1} up`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveQuestion(idx, 1)}
                      disabled={idx === questions.length - 1}
                      aria-label={`Move question ${idx + 1} down`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteQuestion(q.id)}
                      aria-label={`Delete question ${idx + 1}`}
                      className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE]"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <label className="flex flex-col gap-1">
                  <span className="sr-only">Question {idx + 1}</span>
                  <textarea
                    aria-label={`Question ${idx + 1}`}
                    value={q.text}
                    onChange={(e) => onUpdateQuestion(q.id, { text: e.target.value })}
                    rows={2}
                    className="w-full resize-y rounded-xl border border-[#111314]/20 bg-[#FBF7EE] px-3 py-2 text-sm text-[#111314]"
                  />
                </label>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                  <label className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-xs font-semibold text-[#111314]/70">
                      Client&apos;s answer
                    </span>
                    <input
                      type="text"
                      aria-label={`Client answer for question ${idx + 1}`}
                      value={answerValue}
                      onChange={(e) => onUpdateQuestion(q.id, { answer: e.target.value })}
                      placeholder="Paste client reply (e.g. 5 pages, or maybe 5 pages)"
                      className="min-h-[44px] w-full rounded-xl border border-[#111314]/20 bg-[#FBF7EE] px-3 text-sm text-[#111314]"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={answerValue.trim().length === 0}
                    onClick={() => onApplyReply(q, answerValue)}
                    className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#3D5A45] px-4 text-xs font-semibold text-[#FBF7EE] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Apply reply
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      )}

      <form onSubmit={handleAdd} className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="add-question-input" className="sr-only">
          Add question
        </label>
        <input
          id="add-question-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a question"
          className="min-h-[44px] min-w-0 flex-1 rounded-full border border-[#111314]/25 bg-white px-4 text-sm text-[#111314]"
        />
        <select
          aria-label="New question priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          className="min-h-[44px] rounded-full border border-[#111314]/25 bg-white px-3 text-xs font-semibold text-[#111314]"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          disabled={draft.trim().length === 0}
          className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#111314] px-5 text-xs font-semibold text-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add question</span>
        </button>
      </form>
    </div>
  )
}
