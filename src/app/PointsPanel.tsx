'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2, Check, X } from 'lucide-react'
import { WEBSITE_CHECKLIST } from '@/src/engine'
import type { ChecklistId, Label, Point } from '@/src/engine'
import { LABEL_META, StatusBadge } from './StatusBadge'

interface PointsPanelProps {
  points: readonly Point[]
  selectedPointId: string | null
  onSelectPoint: (pointId: string | null) => void
  onUpdatePoint: (id: string, patch: { text: string; label: Label }) => void
  onRelabelPoint: (id: string, label: Label) => void
  onDeletePoint: (id: string) => void
  onAddPoint: (input: { checklistId: ChecklistId; label: Label; text: string }) => void
}

const GROUP_ORDER: readonly Label[] = ['confirmed', 'unclear', 'missing', 'not_requested']

const CHECKLIST_LABELS: Record<ChecklistId, string> = Object.fromEntries(
  WEBSITE_CHECKLIST.map((item) => [item.id, item.label])
) as Record<ChecklistId, string>

export function PointsPanel({
  points,
  selectedPointId,
  onSelectPoint,
  onUpdatePoint,
  onRelabelPoint,
  onDeletePoint,
  onAddPoint,
}: PointsPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [editLabel, setEditLabel] = useState<Label>('confirmed')

  const [showAdd, setShowAdd] = useState(false)
  const [newChecklistId, setNewChecklistId] = useState<ChecklistId>('purpose')
  const [newLabel, setNewLabel] = useState<Label>('confirmed')
  const [newText, setNewText] = useState('')

  const foundAnyFromMessage = points.some((p) => p.label !== 'missing')

  const startEdit = (pt: Point) => {
    setEditingId(pt.id)
    setEditText(pt.text)
    setEditLabel(pt.label)
  }

  const submitEdit = (id: string) => {
    const trimmed = editText.trim()
    if (!trimmed) return
    onUpdatePoint(id, { text: trimmed, label: editLabel })
    setEditingId(null)
  }

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newText.trim()
    if (!trimmed) return
    onAddPoint({ checklistId: newChecklistId, label: newLabel, text: trimmed })
    setNewText('')
    setShowAdd(false)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#111314]/70">
          Select a point to highlight its words in the message.
        </p>
        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          aria-expanded={showAdd}
          className="ws-btn-sweep inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border-2 border-[#111314] px-4 py-2 text-xs font-semibold text-[#111314]"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add point</span>
        </button>
      </div>

      {showAdd && (
        <form
          onSubmit={submitAdd}
          className="flex flex-col gap-3 rounded-2xl border border-[#111314]/20 bg-white p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1 text-xs font-semibold">
              <label htmlFor="add-point-checklist">Checklist item</label>
              <select
                id="add-point-checklist"
                value={newChecklistId}
                onChange={(e) => setNewChecklistId(e.target.value as ChecklistId)}
                className="min-h-[44px] rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3 text-sm font-medium text-[#111314]"
              >
                {WEBSITE_CHECKLIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1 text-xs font-semibold">
              <label htmlFor="add-point-label">Label</label>
              <select
                id="add-point-label"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value as Label)}
                className="min-h-[44px] rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3 text-sm font-medium text-[#111314]"
              >
                {GROUP_ORDER.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    {LABEL_META[lbl].text}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex flex-col gap-1 text-xs font-semibold">
            <span>Point</span>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="e.g. Client wants 5 pages"
              className="min-h-[44px] rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3 text-sm text-[#111314]"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={newText.trim().length === 0}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#111314] px-5 py-2 text-xs font-semibold text-[#FBF7EE] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Check className="size-4" aria-hidden="true" />
              <span>Save point</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#111314]/25 px-4 py-2 text-xs font-semibold text-[#111314]"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {!foundAnyFromMessage && (
        <div
          role="status"
          className="rounded-2xl border border-[#2B5E5B]/35 bg-white p-4 text-sm text-[#111314]"
        >
          No requirements were found in the message. Every checklist item is currently Missing.
        </div>
      )}

      {points.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#111314]/30 p-6 text-sm text-[#111314]/75">
          No points left. Add a point manually or re-analyse the message.
        </p>
      ) : (
        GROUP_ORDER.map((groupLabel) => {
          const groupPoints = points.filter((p) => p.label === groupLabel)
          if (groupPoints.length === 0) return null
          const { text: groupTitle, Icon } = LABEL_META[groupLabel]

          return (
            <section key={groupLabel} aria-labelledby={`group-${groupLabel}`} className="flex flex-col gap-3">
              <h3 id={`group-${groupLabel}`} className="flex items-center gap-2 text-sm font-bold tracking-tight">
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span>{groupTitle}</span>
                <span className="text-xs font-medium text-[#111314]/60">({groupPoints.length})</span>
              </h3>

              <ul className="flex flex-col gap-2.5">
                {groupPoints.map((pt) => {
                  const isSelected = selectedPointId === pt.id
                  const isEditing = editingId === pt.id
                  const isManual = pt.source === 'freelancer_edit'
                  const hasEvidence = !isManual && pt.evidence.length > 0

                  return (
                    <li
                      key={pt.id}
                      className={`rounded-2xl border bg-white p-4 transition-colors ${
                        isSelected ? 'border-[#111314] ring-2 ring-[#EB5D33]' : 'border-[#111314]/15'
                      }`}
                    >
                      {isEditing ? (
                        <div className="flex flex-col gap-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-[#111314]/70">
                              {CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId}
                            </span>
                            <select
                              aria-label="Label"
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value as Label)}
                              className="min-h-[44px] rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3 text-xs font-semibold text-[#111314]"
                            >
                              {GROUP_ORDER.map((lbl) => (
                                <option key={lbl} value={lbl}>
                                  {LABEL_META[lbl].text}
                                </option>
                              ))}
                            </select>
                          </div>

                          <textarea
                            aria-label="Edit point text"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            rows={2}
                            className="w-full rounded-xl border border-[#111314]/25 bg-[#FBF7EE] p-3 text-sm text-[#111314]"
                          />

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => submitEdit(pt.id)}
                              disabled={editText.trim().length === 0}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[#111314] px-4 py-2 text-xs font-semibold text-[#FBF7EE] disabled:opacity-40"
                            >
                              <Check className="size-4" aria-hidden="true" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-full border border-[#111314]/25 px-4 py-2 text-xs font-semibold text-[#111314]"
                            >
                              <X className="size-4" aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              disabled={!hasEvidence}
                              onClick={() => onSelectPoint(isSelected ? null : pt.id)}
                              className={`flex min-h-[44px] flex-1 flex-col items-start gap-1.5 text-left ${
                                hasEvidence ? 'cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <StatusBadge label={pt.label} />
                                <span className="text-sm font-bold text-[#111314]">
                                  {CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId}
                                </span>
                                {isManual && (
                                  <span className="rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-2.5 py-0.5 text-xs font-semibold text-[#111314]">
                                    Edited by you
                                  </span>
                                )}
                                {pt.source === 'client_reply' && (
                                  <span className="rounded-full bg-[#3D5A45]/15 px-2.5 py-0.5 text-xs font-semibold text-[#3D5A45]">
                                    Client reply
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-[#111314]/85">{pt.text}</p>
                            </button>

                            <div className="flex shrink-0 items-center gap-1">
                              <select
                                aria-label={`Relabel ${CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId}`}
                                value={pt.label}
                                onChange={(e) => onRelabelPoint(pt.id, e.target.value as Label)}
                                className="min-h-[44px] cursor-pointer rounded-full border border-[#111314]/20 bg-[#FBF7EE] px-3 text-xs font-semibold text-[#111314]"
                              >
                                {GROUP_ORDER.map((lbl) => (
                                  <option key={lbl} value={lbl}>
                                    {LABEL_META[lbl].text}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => startEdit(pt)}
                                aria-label={`Edit ${CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId}`}
                                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE]"
                              >
                                <Pencil className="size-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePoint(pt.id)}
                                aria-label={`Delete ${CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId}`}
                                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#111314]/15 text-[#111314] hover:bg-[#FBF7EE]"
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          {hasEvidence && (
                            <ul className="flex flex-col gap-1 border-t border-[#111314]/10 pt-2.5 text-xs text-[#111314]/75">
                              {pt.evidence.map((ev) => (
                                <li key={`${ev.start}-${ev.end}`} className="break-words">
                                  <q className="italic text-[#111314]">{ev.quote}</q>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}
