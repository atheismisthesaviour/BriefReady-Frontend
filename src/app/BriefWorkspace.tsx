'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Check, Copy, RotateCcw, Sparkles } from 'lucide-react'
import {
  analyse,
  applyClientReply,
  CHECKLISTS_BY_TYPE,
  PROJECT_TYPES,
  SAMPLE_REQUESTS,
  VAGUE_WORDS,
} from '@/src/engine'
import type {
  BriefField,
  ChecklistId,
  ChecklistItem,
  Label,
  Point,
  Priority,
  ProjectTypeId,
  Question,
  VagueWordEntry,
} from '@/src/engine'
import { BriefPanel } from './BriefPanel'
import { ChecklistPanel } from './ChecklistPanel'
import { HighlightedMessage } from './HighlightedMessage'
import { PointsPanel } from './PointsPanel'
import { QuestionsPanel } from './QuestionsPanel'
import { LABEL_META } from './StatusBadge'
import { VagueWordsPanel } from './VagueWordsPanel'
import { buildSuggestQuestionsPayload } from './suggest-payload'
import type { SuggestedQuestionItem } from './suggest-payload'
import {
  allToText,
  copyTextWithFallback,
  syncBriefFromPoints,
  syncChecklistFromPoints,
} from './helpers'

type TabId = 'message' | 'points' | 'brief' | 'checklist' | 'questions'

const MAX_LENGTH = 15000

const TABS: readonly { id: TabId; label: string; mobileOnly?: boolean }[] = [
  { id: 'message', label: 'Message', mobileOnly: true },
  { id: 'points', label: 'Points' },
  { id: 'brief', label: 'Brief' },
  { id: 'checklist', label: 'Checklist' },
  { id: 'questions', label: 'Questions' },
]

export function BriefWorkspace() {
  const [input, setInput] = useState('')
  const [submitted, setSubmitted] = useState<string | null>(null)
  const [projectType, setProjectType] = useState<ProjectTypeId | null>(null)
  const [isTypeOverridden, setIsTypeOverridden] = useState(false)
  const [pendingTypeChange, setPendingTypeChange] = useState<ProjectTypeId | null>(null)
  const [points, setPoints] = useState<Point[]>([])
  const [brief, setBrief] = useState<BriefField[]>([])
  const [checklist, setChecklist] = useState<ChecklistItem[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [suggestedQuestions, setSuggestedQuestions] = useState<SuggestedQuestionItem[]>([])
  const [suggestLoading, setSuggestLoading] = useState(false)
  const [suggestError, setSuggestError] = useState<string | null>(null)
  const [vagueWords, setVagueWords] = useState<VagueWordEntry[]>(() => [...VAGUE_WORDS])

  const [activeTab, setActiveTab] = useState<TabId>('points')
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null)
  const [hasManualEdits, setHasManualEdits] = useState(false)
  const [confirmReanalyse, setConfirmReanalyse] = useState(false)
  const [sampleIndex, setSampleIndex] = useState(0)
  const [copyAllStatus, setCopyAllStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  const editedBriefKeysRef = useRef<Set<string>>(new Set())
  const editedChecklistIdsRef = useRef<Set<string>>(new Set())
  const manualCounterRef = useRef(0)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const runAnalysis = (textToAnalyse: string, forcedType?: ProjectTypeId) => {
    const result = analyse(textToAnalyse, {
      vagueWords,
      projectType: forcedType,
    })
    const emptySet = new Set<string>()
    editedBriefKeysRef.current = emptySet
    editedChecklistIdsRef.current = new Set<string>()

    setSubmitted(textToAnalyse)
    setProjectType(result.projectType)
    setIsTypeOverridden(Boolean(forcedType))
    setPendingTypeChange(null)
    setPoints(result.points)
    setBrief(syncBriefFromPoints(result.points, [], emptySet, result.projectType))
    setChecklist(syncChecklistFromPoints(result.points, [], new Set()))
    setQuestions(result.questions)
    setSuggestedQuestions([])
    setSuggestLoading(false)
    setSuggestError(null)
    setSelectedPointId(null)
    setHasManualEdits(false)
    setConfirmReanalyse(false)
    setActiveTab('points')

    window.requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'auto', block: 'nearest' })
    })
  }

  const handleAnalyseSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (input.trim().length === 0) return
    if (submitted !== null && hasManualEdits) {
      setPendingTypeChange(null)
      setConfirmReanalyse(true)
      return
    }
    runAnalysis(input)
  }

  const handleProjectTypeChange = (nextType: ProjectTypeId) => {
    if (submitted === null) return
    if (hasManualEdits) {
      setPendingTypeChange(nextType)
      setConfirmReanalyse(true)
      return
    }
    runAnalysis(submitted, nextType)
  }

  const handleTryExample = () => {
    const sample = SAMPLE_REQUESTS[sampleIndex % SAMPLE_REQUESTS.length]
    setInput(sample.text)
    setSampleIndex((prev) => (prev + 1) % SAMPLE_REQUESTS.length)
    setConfirmReanalyse(false)
  }

  const handleClear = () => {
    setInput('')
    setSubmitted(null)
    setProjectType(null)
    setIsTypeOverridden(false)
    setPendingTypeChange(null)
    setPoints([])
    setBrief([])
    setChecklist([])
    setQuestions([])
    setSuggestedQuestions([])
    setSuggestLoading(false)
    setSuggestError(null)
    setSelectedPointId(null)
    setHasManualEdits(false)
    setConfirmReanalyse(false)
    editedBriefKeysRef.current = new Set()
    editedChecklistIdsRef.current = new Set()
  }

  const applyPointsUpdate = (
    nextPoints: Point[],
    forceRefreshChecklistIds?: ReadonlySet<ChecklistId>
  ) => {
    setPoints(nextPoints)
    setBrief((prev) =>
      syncBriefFromPoints(nextPoints, prev, editedBriefKeysRef.current, projectType)
    )
    setChecklist((prev) =>
      syncChecklistFromPoints(
        nextPoints,
        prev,
        editedChecklistIdsRef.current,
        forceRefreshChecklistIds
      )
    )
    setHasManualEdits(true)
  }

  const handleUpdatePoint = (id: string, patch: { text: string; label: Label }) => {
    const next = points.map((pt) =>
      pt.id === id
        ? {
            ...pt,
            text: patch.text,
            label: patch.label,
            source: 'freelancer_edit' as const,
            evidence: [],
          }
        : pt
    )
    if (selectedPointId === id) setSelectedPointId(null)
    applyPointsUpdate(next)
  }

  const handleRelabelPoint = (id: string, label: Label) => {
    const next = points.map((pt) =>
      pt.id === id
        ? {
            ...pt,
            label,
            source: 'freelancer_edit' as const,
            evidence: [],
          }
        : pt
    )
    if (selectedPointId === id) setSelectedPointId(null)
    applyPointsUpdate(next)
  }

  const handleDeletePoint = (id: string) => {
    const next = points.filter((pt) => pt.id !== id)
    if (selectedPointId === id) setSelectedPointId(null)
    applyPointsUpdate(next)
  }

  const handleAddPoint = (data: { checklistId: ChecklistId; label: Label; text: string }) => {
    manualCounterRef.current += 1
    const added: Point = {
      id: `manual-pt-${manualCounterRef.current}`,
      checklistId: data.checklistId,
      label: data.label,
      text: data.text,
      evidence: [],
      source: 'freelancer_edit',
    }
    applyPointsUpdate([added, ...points])
  }

  const handleUpdateBriefField = (key: string, value: string) => {
    editedBriefKeysRef.current.add(key)
    setBrief((prev) => prev.map((f) => (f.key === key ? { ...f, value } : f)))
    setHasManualEdits(true)
  }

  const handleToggleChecklist = (id: string, done: boolean) => {
    editedChecklistIdsRef.current.add(id)
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, done } : item)))
    setHasManualEdits(true)
  }

  const handleEditChecklist = (id: string, text: string) => {
    editedChecklistIdsRef.current.add(id)
    setChecklist((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, text, tbc: false, source: 'manual' } : item
      )
    )
    setHasManualEdits(true)
  }

  const handleDeleteChecklist = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id))
    setHasManualEdits(true)
  }

  const handleAddChecklist = (text: string) => {
    manualCounterRef.current += 1
    const added: ChecklistItem = {
      id: `manual-chk-${manualCounterRef.current}`,
      text,
      done: false,
      tbc: false,
      source: 'manual',
    }
    setChecklist((prev) => [...prev, added])
    setHasManualEdits(true)
  }

  const handleUpdateQuestion = (id: string, patch: Partial<Pick<Question, 'text' | 'answer'>>) => {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)))
    setHasManualEdits(true)
  }

  const handleApplyReply = (question: Question, answer: string) => {
    const trimmed = answer.trim()
    if (!trimmed) return

    const nextPoints = applyClientReply(points, question, trimmed, {
      vagueWords,
      projectType: projectType ?? undefined,
    })
    const targetIds = new Set<ChecklistId>(question.checklistIds)
    for (const cid of targetIds) {
      // Allow brief & checklist items answered by client reply to refresh unless another item was edited
      editedBriefKeysRef.current.delete(cid)
      editedChecklistIdsRef.current.delete(`chk-${cid}`)
    }
    if (question.checklistIds.some((id) => id.startsWith('feature_'))) {
      editedBriefKeysRef.current.delete('features')
    }

    setQuestions((prev) =>
      prev.map((q) => (q.id === question.id ? { ...q, answer: trimmed } : q))
    )
    applyPointsUpdate(nextPoints, targetIds)
  }

  const handleMoveQuestion = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= questions.length) return
    const next = [...questions]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    setQuestions(next)
    setHasManualEdits(true)
  }

  const handleDeleteQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id))
    setHasManualEdits(true)
  }

  const handleAddQuestion = (text: string, priority: Priority) => {
    manualCounterRef.current += 1
    const added: Question = {
      id: `manual-q-${manualCounterRef.current}`,
      checklistIds: [],
      text,
      priority,
      origin: 'manual',
    }
    setQuestions((prev) => [...prev, added])
    setHasManualEdits(true)
  }

  const handleSuggestQuestions = async () => {
    if (suggestLoading || points.length === 0) return

    const payload = buildSuggestQuestionsPayload(projectType, points)
    if (payload.items.length === 0) return

    setSuggestLoading(true)
    setSuggestError(null)
    setActiveTab('questions')

    try {
      const res = await fetch('/api/suggest-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const body: unknown = await res.json().catch(() => null)
      if (!res.ok) {
        const message =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error?: unknown }).error === 'string'
            ? (body as { error: string }).error
            : 'Suggestions unavailable right now. Your brief and checklist still work normally.'
        setSuggestError(message)
        return
      }

      const rawSuggestions =
        typeof body === 'object' &&
        body !== null &&
        'suggestions' in body &&
        Array.isArray((body as { suggestions?: unknown }).suggestions)
          ? (body as { suggestions: unknown[] }).suggestions
          : []

      const existingLower = new Set(questions.map((q) => q.text.trim().toLowerCase()))
      const valid: SuggestedQuestionItem[] = []
      for (const entry of rawSuggestions) {
        if (
          typeof entry === 'object' &&
          entry !== null &&
          typeof (entry as SuggestedQuestionItem).id === 'string' &&
          typeof (entry as SuggestedQuestionItem).text === 'string' &&
          ((entry as SuggestedQuestionItem).priority === 'high' ||
            (entry as SuggestedQuestionItem).priority === 'medium' ||
            (entry as SuggestedQuestionItem).priority === 'low')
        ) {
          const text = (entry as SuggestedQuestionItem).text.trim()
          if (text && !existingLower.has(text.toLowerCase())) {
            valid.push({
              id: (entry as SuggestedQuestionItem).id,
              text,
              priority: (entry as SuggestedQuestionItem).priority,
            })
          }
        }
      }

      if (valid.length === 0) {
        setSuggestError('No new suggestions returned.')
        return
      }

      setSuggestedQuestions(valid)
    } catch {
      setSuggestError('Could not reach suggestions service. Your brief and checklist still work normally.')
    } finally {
      setSuggestLoading(false)
    }
  }

  const handleAddSuggestedQuestion = (suggestion: SuggestedQuestionItem) => {
    setSuggestedQuestions((prev) => prev.filter((item) => item.id !== suggestion.id))
    manualCounterRef.current += 1
    const added: Question = {
      id: `suggested-q-${manualCounterRef.current}`,
      checklistIds: [],
      text: suggestion.text,
      priority: suggestion.priority,
      origin: 'suggested',
    }
    setQuestions((prev) => [...prev, added])
    setHasManualEdits(true)
  }

  const handleDismissSuggestedQuestion = (id: string) => {
    setSuggestedQuestions((prev) => prev.filter((item) => item.id !== id))
  }

  const handleCopyAll = async () => {
    const ok = await copyTextWithFallback(allToText(brief, checklist, questions))
    setCopyAllStatus(ok ? 'copied' : 'failed')
    window.setTimeout(() => setCopyAllStatus('idle'), 1800)
  }

  const desktopTab: Exclude<TabId, 'message'> = activeTab === 'message' ? 'points' : activeTab

  const counts: Record<Label, number> = {
    confirmed: points.filter((p) => p.label === 'confirmed').length,
    unclear: points.filter((p) => p.label === 'unclear').length,
    missing: points.filter((p) => p.label === 'missing').length,
    not_requested: points.filter((p) => p.label === 'not_requested').length,
  }

  return (
    <div className="briefready-workspace flex flex-col">
      <header className="border-b border-[#111314]/15 bg-[#EB5D33] text-[#111314]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:px-10">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-4 text-xs font-semibold text-[#111314] hover:bg-[#111314] hover:text-[#FBF7EE]"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>BriefReady</span>
            </Link>
            <span className="text-xs font-semibold tracking-wide text-[#111314]/85">
              Runs in your browser
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 md:px-10 md:py-10">
        <section aria-labelledby="paste-heading" className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 id="paste-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
              Paste a client request
            </h1>
            <span className="text-xs font-medium tabular-nums text-[#111314]/65">
              {input.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()} characters
            </span>
          </div>

          <form
            onSubmit={handleAnalyseSubmit}
            className="flex flex-col gap-4 rounded-2xl border border-[#111314]/15 bg-white p-4 sm:p-6"
          >
            <label htmlFor="client-message-input" className="sr-only">
              Client message
            </label>
            <textarea
              id="client-message-input"
              value={input}
              maxLength={MAX_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === 'Enter' &&
                  (e.metaKey || e.ctrlKey) &&
                  !e.nativeEvent.isComposing &&
                  input.trim().length > 0
                ) {
                  e.preventDefault()
                  if (submitted !== null && hasManualEdits) {
                    setConfirmReanalyse(true)
                  } else {
                    runAnalysis(input)
                  }
                }
              }}
              rows={6}
              placeholder="Paste the client's message here..."
              className="w-full resize-y rounded-xl border border-[#111314]/20 bg-[#FBF7EE] p-4 text-sm leading-relaxed text-[#111314] placeholder:text-[#111314]/45 sm:text-base"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTryExample}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-4 text-xs font-semibold text-[#111314] hover:border-[#111314]"
                >
                  Try an example
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={input.length === 0 && submitted === null}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[#111314]/20 px-4 text-xs font-semibold text-[#111314] hover:border-[#111314] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {submitted === null && (
                  <button
                    type="button"
                    disabled
                    title="Analyse a client message first"
                    className="inline-flex min-h-[44px] cursor-not-allowed items-center gap-2 rounded-full border border-[#111314]/25 bg-white px-4 text-xs font-semibold text-[#111314] opacity-40"
                  >
                    <Sparkles className="size-4" aria-hidden="true" />
                    <span>Suggest questions</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={input.trim().length === 0}
                  style={{
                    ['--ws-sweep-bg' as string]: '#EB5D33',
                    ['--ws-sweep-ink' as string]: '#111314',
                  }}
                  className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-[#111314] bg-[#111314] px-6 text-sm font-semibold text-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  <span>Analyse</span>
                </button>
              </div>
            </div>
          </form>

          {confirmReanalyse && (
            <div
              role="alertdialog"
              aria-labelledby="reanalyse-confirm-title"
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#111314] bg-[#EB5D33]/15 p-4"
            >
              <p id="reanalyse-confirm-title" className="text-sm font-semibold text-[#111314]">
                {pendingTypeChange
                  ? 'Changing project type will replace your manual edits.'
                  : 'Re-analysing will replace your manual edits.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    pendingTypeChange
                      ? runAnalysis(submitted ?? input, pendingTypeChange)
                      : runAnalysis(input)
                  }
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full bg-[#111314] px-5 text-xs font-semibold text-[#FBF7EE]"
                >
                  Replace edits
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingTypeChange(null)
                    setConfirmReanalyse(false)
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#111314]/30 bg-white px-5 text-xs font-semibold text-[#111314]"
                >
                  Keep edits
                </button>
              </div>
            </div>
          )}

          <VagueWordsPanel vagueWords={vagueWords} onChange={setVagueWords} />
        </section>

        {submitted === null ? (
          <section
            aria-label="Empty workspace"
            className="rounded-2xl border border-dashed border-[#111314]/25 px-6 py-12 text-center"
          >
            <p className="text-sm font-medium text-[#111314]/70">
              No brief yet. Paste a client message or try an example.
            </p>
          </section>
        ) : (
          <section ref={resultsRef} aria-label="Analysis results" className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#111314]/15 pb-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 rounded-full border border-[#111314]/20 bg-white pl-3 pr-1.5 py-1">
                  <label htmlFor="project-type-select" className="text-xs font-semibold text-[#111314]/70">
                    Type
                  </label>
                  <select
                    id="project-type-select"
                    aria-label="Project type"
                    value={projectType ?? 'general'}
                    onChange={(e) => handleProjectTypeChange(e.target.value as ProjectTypeId)}
                    className="min-h-[36px] cursor-pointer rounded-full bg-[#FBF7EE] px-2.5 text-xs font-bold text-[#111314]"
                  >
                    {PROJECT_TYPES.map((pt) => (
                      <option key={pt.id} value={pt.id}>
                        {pt.label}
                      </option>
                    ))}
                  </select>
                  <span className="hidden pr-1.5 text-[11px] font-medium text-[#111314]/60 sm:inline">
                    {isTypeOverridden ? 'Selected' : 'Detected'}
                  </span>
                </div>

                <ul aria-label="Summary counts" className="flex flex-wrap items-center gap-2">
                  {(['confirmed', 'unclear', 'missing', 'not_requested'] as const).map((lbl) => {
                    const { text, Icon } = LABEL_META[lbl]
                    return (
                      <li
                        key={lbl}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#111314]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#111314]"
                      >
                        <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">{counts[lbl]}</span>
                        <span>{text}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSuggestQuestions}
                  disabled={points.length === 0 || suggestLoading}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#111314]/25 bg-white px-4 py-2 text-xs font-semibold text-[#111314] hover:border-[#111314] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Sparkles className="size-4" aria-hidden="true" />
                  <span>{suggestLoading ? 'Suggesting...' : 'Suggest questions'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 border-[#111314] px-5 py-2 text-xs font-semibold text-[#111314]"
                >
                  {copyAllStatus === 'copied' ? (
                    <Check className="size-4" aria-hidden="true" />
                  ) : (
                    <Copy className="size-4" aria-hidden="true" />
                  )}
                  <span aria-live="polite">
                    {copyAllStatus === 'copied'
                      ? 'All copied'
                      : copyAllStatus === 'failed'
                        ? 'Copy failed'
                        : 'Copy all'}
                  </span>
                </button>
              </div>
            </div>

            {/* Mobile tabs (Message, Points, Brief, Checklist, Questions) + Desktop tabs */}
            <div role="tablist" aria-label="Review views" className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const selected = tab.mobileOnly
                  ? activeTab === tab.id
                  : activeTab === tab.id || (activeTab === 'message' && tab.id === 'points')
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-h-[44px] cursor-pointer rounded-full px-5 text-xs font-semibold transition-colors ${
                      tab.mobileOnly ? 'md:hidden' : ''
                    } ${
                      selected
                        ? 'bg-[#111314] text-[#FBF7EE]'
                        : 'border border-[#111314]/20 bg-white text-[#111314] hover:border-[#111314]'
                    }`}
                  >
                    {tab.label}
                    {tab.id === 'questions' ? ` (${questions.length})` : ''}
                  </button>
                )
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
              <div
                id="panel-message"
                className={`min-w-0 md:sticky md:top-6 md:col-span-5 md:block ${
                  activeTab === 'message' ? 'block' : 'hidden'
                }`}
              >
                <HighlightedMessage
                  original={submitted}
                  points={points}
                  selectedPointId={selectedPointId}
                  onSelectPoint={setSelectedPointId}
                />
              </div>

              <div
                role="tabpanel"
                id={`panel-${desktopTab}`}
                aria-labelledby={`tab-${desktopTab}`}
                className={`min-w-0 flex-col gap-6 md:col-span-7 md:flex ${
                  activeTab === 'message' ? 'hidden' : 'flex'
                }`}
              >
                {desktopTab === 'points' && (
                  <PointsPanel
                    points={points}
                    checklist={CHECKLISTS_BY_TYPE[projectType ?? 'website']}
                    selectedPointId={selectedPointId}
                    onSelectPoint={setSelectedPointId}
                    onUpdatePoint={handleUpdatePoint}
                    onRelabelPoint={handleRelabelPoint}
                    onDeletePoint={handleDeletePoint}
                    onAddPoint={handleAddPoint}
                  />
                )}

                {desktopTab === 'brief' && (
                  <BriefPanel brief={brief} onUpdateField={handleUpdateBriefField} />
                )}

                {desktopTab === 'checklist' && (
                  <ChecklistPanel
                    items={checklist}
                    onToggle={handleToggleChecklist}
                    onEdit={handleEditChecklist}
                    onDelete={handleDeleteChecklist}
                    onAdd={handleAddChecklist}
                  />
                )}

                {desktopTab === 'questions' && (
                  <QuestionsPanel
                    questions={questions}
                    suggestedQuestions={suggestedQuestions}
                    suggestError={suggestError}
                    onAddSuggestedQuestion={handleAddSuggestedQuestion}
                    onDismissSuggestedQuestion={handleDismissSuggestedQuestion}
                    onUpdateQuestion={handleUpdateQuestion}
                    onApplyReply={handleApplyReply}
                    onMoveQuestion={handleMoveQuestion}
                    onDeleteQuestion={handleDeleteQuestion}
                    onAddQuestion={handleAddQuestion}
                  />
                )}
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
