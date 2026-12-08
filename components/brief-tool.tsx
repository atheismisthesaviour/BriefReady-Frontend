'use client'

import { useRef, useState } from 'react'
import { Sparkles, RotateCcw } from 'lucide-react'
import { analyze, briefToMarkdown, type Analysis, type BriefField, type ChecklistItem, type Question } from '@/lib/analyze'
import { SAMPLES } from '@/lib/samples'
import { cn } from '@/lib/utils'
import { OriginalRequest } from './original-request'
import { ReviewList } from './review-list'
import { BriefEditor } from './brief-editor'
import { ChecklistEditor } from './checklist-editor'
import { QuestionsList } from './questions-list'
import { CopyButton } from './copy-button'
import { PartsView } from './parts-view'

const TABS = [
  { id: 'review', label: 'Review' },
  { id: 'parts', label: 'How it read' },
  { id: 'brief', label: 'Brief' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'questions', label: 'Questions' },
] as const
type TabId = (typeof TABS)[number]['id']

const MAX_LENGTH = 6000

export function BriefTool() {
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [analysis, setAnalysis] = useState<Analysis | null>(null)
  const [brief, setBrief] = useState<BriefField[]>([])
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [tab, setTab] = useState<TabId>('review')
  const [error, setError] = useState('')
  const resultsRef = useRef<HTMLDivElement>(null)

  function run() {
    const text = input.trim()
    if (text.length < 10) {
      setError('Paste a project request of at least a sentence.')
      return
    }
    setError('')
    const result = analyze(text)
    setSubmitted(text)
    setAnalysis(result)
    setBrief(result.brief)
    setChecklist(result.checklist)
    setQuestions(result.questions)
    setTab('review')
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function reset() {
    setInput('')
    setSubmitted('')
    setAnalysis(null)
    setError('')
  }

  const counts = analysis
    ? {
        confirmed: analysis.items.filter((i) => i.status === 'confirmed').length,
        unclear: analysis.items.filter((i) => i.status === 'unclear').length,
        missing: analysis.items.filter((i) => i.status === 'missing').length,
        excluded: analysis.items.filter((i) => i.status === 'excluded').length,
      }
    : null

  return (
    <section id="tool" aria-labelledby="tool-heading" className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-20">
      <div className="flex flex-col gap-3">
        <h2 id="tool-heading" className="text-balance font-display text-4xl font-extrabold tracking-tight md:text-5xl">
          Paste the request. Get the real brief.
        </h2>
        <p className="max-w-2xl text-pretty leading-relaxed text-muted-foreground">
          Runs entirely in your browser — nothing you paste is sent anywhere. Every point is labelled Confirmed, Unclear or
          Missing, and nothing is assumed.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          run()
        }}
        className="flex flex-col gap-4 rounded-2xl bg-card p-4 md:p-6"
      >
        <label htmlFor="request" className="text-sm font-semibold">
          Client request
        </label>
        <textarea
          id="request"
          value={input}
          onChange={(e) => setInput(e.target.value.slice(0, MAX_LENGTH))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing && e.keyCode !== 229) run()
          }}
          rows={7}
          placeholder="e.g. Hey, can you build a modern website for my bakery quickly? Need it ASAP."
          aria-describedby="request-help"
          className="w-full resize-y rounded-xl border bg-background px-4 py-3 text-base leading-relaxed focus-visible:outline-2 focus-visible:outline-ring"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" id="request-help">
            <span className="text-xs text-muted-foreground">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setInput(s.text)}
                className="rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted"
              >
                {s.label}
              </button>
            ))}
            <span className="text-xs text-muted-foreground">
              {input.length}/{MAX_LENGTH}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {analysis && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium hover:bg-muted"
              >
                <RotateCcw className="size-4" aria-hidden="true" /> Clear
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-primary-foreground transition-transform hover:-translate-y-0.5"
            >
              <Sparkles className="size-4" aria-hidden="true" /> Review request
            </button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}
      </form>

      {analysis && counts && (
        <div ref={resultsRef} className="flex scroll-mt-6 flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm" aria-live="polite">
              <strong className="text-confirmed">{counts.confirmed} confirmed</strong>
              {' · '}
              <strong className="text-unclear">{counts.unclear} unclear</strong>
              {' · '}
              <strong>{counts.missing} missing</strong>
              {' · '}
              {counts.excluded > 0 && (
                <>
                  <strong>{counts.excluded} not requested</strong>
                  {' · '}
                </>
              )}
              {analysis.vague.length} vague term{analysis.vague.length === 1 ? '' : 's'}
            </p>
            <CopyButton getText={() => briefToMarkdown(brief, checklist, questions, submitted)} label="Copy full brief" />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <div className="lg:sticky lg:top-6">
                <OriginalRequest text={submitted} analysis={analysis} />
              </div>
            </div>

            <div className="flex flex-col gap-6 lg:col-span-3">
              <div role="tablist" aria-label="Results" className="flex gap-1 overflow-x-auto rounded-full bg-muted p-1">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    id={`tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls={`panel-${t.id}`}
                    onClick={() => setTab(t.id)}
                    className={cn(
                      'flex-1 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                      tab === t.id ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t.label}
                    {t.id === 'questions' && ` (${questions.length})`}
                  </button>
                ))}
              </div>

              <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
                {tab === 'review' && <ReviewList analysis={analysis} />}
                {tab === 'parts' && <PartsView parts={analysis.parts} />}
                {tab === 'brief' && <BriefEditor brief={brief} onChange={setBrief} />}
                {tab === 'checklist' && <ChecklistEditor items={checklist} onChange={setChecklist} />}
                {tab === 'questions' && <QuestionsList questions={questions} onChange={setQuestions} />}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
