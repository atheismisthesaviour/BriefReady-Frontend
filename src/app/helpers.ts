import { ALL_CHECKLIST_ITEMS, CHECKLISTS_BY_TYPE, TBC } from '@/src/engine'
import type {
  BriefField,
  ChecklistId,
  ChecklistItem,
  Label,
  Point,
  ProjectTypeId,
  Question,
} from '@/src/engine'

export interface MessageSegment {
  text: string
  start: number
  end: number
  pointIds: string[]
  primaryLabel: Label | null
}

const LABEL_PRIORITY: Record<Label, number> = {
  unclear: 0,
  confirmed: 1,
  not_requested: 2,
  missing: 3,
}

const FEATURE_IDS: readonly ChecklistId[] = [
  'feature_form',
  'feature_contact_details',
  'feature_blog',
  'feature_shop',
  'feature_login',
  'feature_gallery',
]

const CORE_WEBSITE_BRIEF_ORDER: readonly {
  key: BriefField['key']
  label: string
  checklistId?: ChecklistId
}[] = [
  { key: 'purpose', label: 'Project', checklistId: 'purpose' },
  { key: 'features', label: 'Features' },
  { key: 'client_assets', label: 'Client provides', checklistId: 'client_assets' },
  { key: 'pages', label: 'Pages', checklistId: 'pages' },
  { key: 'content', label: 'Content', checklistId: 'content' },
  { key: 'form_fields', label: 'Form fields', checklistId: 'form_fields' },
  { key: 'style', label: 'Style', checklistId: 'style' },
  { key: 'deadline', label: 'Deadline', checklistId: 'deadline' },
]

const CONDITIONAL_STATED_FIELDS: readonly {
  key: ChecklistId
  label: string
}[] = [
  { key: 'budget', label: 'Budget' },
  { key: 'definition_of_done', label: 'Constraints & sign-off' },
]

export const CHECKLIST_LABELS: Record<ChecklistId, string> = Object.fromEntries(
  ALL_CHECKLIST_ITEMS.map((item) => [item.id, item.label])
) as Record<ChecklistId, string>

export function buildMessageSegments(
  original: string,
  points: readonly Point[]
): MessageSegment[] {
  if (original.length === 0) return []

  interface SpanTag {
    start: number
    end: number
    pointId: string
    label: Label
  }

  const tags: SpanTag[] = []
  const boundaries = new Set<number>([0, original.length])

  for (const pt of points) {
    if (pt.label === 'missing') continue
    for (const ev of pt.evidence) {
      if (
        ev.start >= 0 &&
        ev.end <= original.length &&
        ev.start < ev.end &&
        original.slice(ev.start, ev.end) === ev.quote
      ) {
        tags.push({ start: ev.start, end: ev.end, pointId: pt.id, label: pt.label })
        boundaries.add(ev.start)
        boundaries.add(ev.end)
      }
    }
  }

  const sortedPoints = Array.from(boundaries).sort((a, b) => a - b)
  const segments: MessageSegment[] = []

  for (let i = 0; i < sortedPoints.length - 1; i++) {
    const start = sortedPoints[i]
    const end = sortedPoints[i + 1]
    if (start >= end) continue

    const active = tags.filter((t) => t.start <= start && t.end >= end)
    const pointIds = Array.from(new Set(active.map((t) => t.pointId)))
    let primaryLabel: Label | null = null
    if (active.length > 0) {
      primaryLabel = [...active].sort(
        (a, b) => LABEL_PRIORITY[a.label] - LABEL_PRIORITY[b.label]
      )[0].label
    }

    segments.push({
      text: original.slice(start, end),
      start,
      end,
      pointIds,
      primaryLabel,
    })
  }

  return segments
}

export function syncBriefFromPoints(
  points: readonly Point[],
  previousBrief: readonly BriefField[],
  editedKeys: ReadonlySet<string>,
  projectType: ProjectTypeId | null = 'website'
): BriefField[] {
  const byChecklist = new Map<ChecklistId, Point[]>()
  for (const pt of points) {
    const arr = byChecklist.get(pt.checklistId) ?? []
    arr.push(pt)
    byChecklist.set(pt.checklistId, arr)
  }

  const prevMap = new Map<string, BriefField>()
  for (const field of previousBrief) {
    prevMap.set(field.key, field)
  }

  const fields: BriefField[] = []
  const effectiveType: ProjectTypeId = projectType ?? 'website'

  if (effectiveType === 'website') {
    for (const spec of CORE_WEBSITE_BRIEF_ORDER) {
      if (editedKeys.has(spec.key)) {
        const existing = prevMap.get(spec.key)
        if (existing) {
          fields.push(existing)
          continue
        }
      }

      if (spec.key === 'features') {
        const featurePoints = FEATURE_IDS.flatMap((id) => byChecklist.get(id) ?? [])
        const confirmed = featurePoints.filter((p) => p.label === 'confirmed')
        const hasUnclear = featurePoints.some((p) => p.label === 'unclear')

        if (confirmed.length > 0) {
          fields.push({
            key: 'features',
            label: spec.label,
            value: confirmed.map((p) => p.text).join(', '),
            status: 'confirmed',
          })
        } else {
          fields.push({
            key: 'features',
            label: spec.label,
            value: TBC,
            status: hasUnclear ? 'unclear' : 'missing',
          })
        }
        continue
      }

      const cid = spec.checklistId!
      const pts = byChecklist.get(cid) ?? []
      const confirmed = pts.filter((p) => p.label === 'confirmed')

      if (confirmed.length > 0) {
        fields.push({
          key: spec.key,
          label: spec.label,
          value: confirmed.map((p) => p.text).join('; '),
          status: 'confirmed',
        })
      } else {
        const status: Label = pts.some((p) => p.label === 'unclear')
          ? 'unclear'
          : pts.some((p) => p.label === 'not_requested')
            ? 'not_requested'
            : 'missing'
        fields.push({
          key: spec.key,
          label: spec.label,
          value: TBC,
          status,
        })
      }
    }
  } else {
    const checklist = CHECKLISTS_BY_TYPE[effectiveType]
    for (const def of checklist) {
      if (def.id === 'budget' || def.id === 'definition_of_done') continue

      if (editedKeys.has(def.id)) {
        const existing = prevMap.get(def.id)
        if (existing) {
          fields.push(existing)
          continue
        }
      }

      const pts = byChecklist.get(def.id) ?? []
      const confirmed = pts.filter((p) => p.label === 'confirmed')
      if (pts.some((p) => p.label === 'not_requested') && confirmed.length === 0) {
        continue
      }

      fields.push({
        key: def.id,
        label: def.id === 'purpose' ? 'Project' : def.label,
        value: confirmed.length > 0 ? confirmed.map((p) => p.text).join('; ') : TBC,
        status:
          confirmed.length > 0
            ? 'confirmed'
            : pts.some((p) => p.label === 'unclear')
              ? 'unclear'
              : 'missing',
      })
    }
  }

  // Details such as budget & constraints/sign-off only when stated
  for (const spec of CONDITIONAL_STATED_FIELDS) {
    const pts = byChecklist.get(spec.key) ?? []
    const stated = pts.some((p) => p.label === 'confirmed' || p.label === 'unclear')
    if (!stated && !editedKeys.has(spec.key)) continue

    if (editedKeys.has(spec.key)) {
      const existing = prevMap.get(spec.key)
      if (existing) {
        fields.push(existing)
        continue
      }
    }

    const confirmed = pts.filter((p) => p.label === 'confirmed')
    fields.push({
      key: spec.key,
      label: spec.label,
      value: confirmed.length > 0 ? confirmed.map((p) => p.text).join('; ') : TBC,
      status: confirmed.length > 0 ? 'confirmed' : 'unclear',
    })
  }

  const notIncluded = points
    .filter((p) => p.label === 'not_requested')
    .map((p) => CHECKLIST_LABELS[p.checklistId] ?? p.checklistId)

  if (notIncluded.length > 0 || editedKeys.has('not_included')) {
    const uniqueNotIncluded = Array.from(new Set(notIncluded))
    fields.push({
      key: 'not_included',
      label: 'Not included',
      value: editedKeys.has('not_included')
        ? (prevMap.get('not_included')?.value ?? uniqueNotIncluded.join(', '))
        : uniqueNotIncluded.join(', '),
      status: 'not_requested',
    })
  }

  return fields
}

export function syncChecklistFromPoints(
  points: readonly Point[],
  previousChecklist: readonly ChecklistItem[],
  editedIds: ReadonlySet<string>,
  forceRefreshIds?: ReadonlySet<ChecklistId>
): ChecklistItem[] {
  const prevById = new Map<string, ChecklistItem>()
  for (const item of previousChecklist) {
    prevById.set(item.id, item)
  }

  const next: ChecklistItem[] = []
  const seenIds = new Set<string>()

  for (const pt of points) {
    const id = `chk-${pt.checklistId}`
    if (seenIds.has(id)) continue

    const isFeature = FEATURE_IDS.includes(pt.checklistId)
    const label = CHECKLIST_LABELS[pt.checklistId] ?? pt.checklistId

    let derived: ChecklistItem | null = null

    if (pt.label === 'confirmed') {
      if (pt.checklistId === 'pages') {
        derived = {
          id,
          checklistId: pt.checklistId,
          text: `Build pages: ${pt.text}`,
          done: false,
          tbc: false,
          source: pt.source === 'client_reply' ? 'client_reply' : 'engine',
        }
      } else if (isFeature) {
        derived = {
          id,
          checklistId: pt.checklistId,
          text: `Implement ${pt.text.toLowerCase()}`,
          done: false,
          tbc: false,
          source: pt.source === 'client_reply' ? 'client_reply' : 'engine',
        }
      } else if (pt.checklistId !== 'purpose' && pt.checklistId !== 'budget') {
        derived = {
          id,
          checklistId: pt.checklistId,
          text: `${label}: ${pt.text}`,
          done: false,
          tbc: false,
          source: pt.source === 'client_reply' ? 'client_reply' : 'engine',
        }
      }
    } else if (pt.label === 'not_requested') {
      derived = {
        id,
        checklistId: pt.checklistId,
        text: `Out of scope: do not include ${label.toLowerCase()}`,
        done: false,
        tbc: false,
        source: pt.source === 'client_reply' ? 'client_reply' : 'engine',
      }
    } else if (
      pt.checklistId !== 'purpose' &&
      pt.checklistId !== 'budget' &&
      pt.checklistId !== 'definition_of_done' &&
      (pt.checklistId !== 'form_fields' ||
        points.some(
          (p) =>
            p.checklistId === 'feature_form' &&
            p.label !== 'missing' &&
            p.label !== 'not_requested'
        )) &&
      (!isFeature || pt.label === 'unclear')
    ) {
      derived = {
        id,
        checklistId: pt.checklistId,
        text: `${label}: ${TBC}`,
        done: false,
        tbc: true,
        source: pt.source === 'client_reply' ? 'client_reply' : 'engine',
      }
    }

    if (!derived) continue
    seenIds.add(id)

    const existing = prevById.get(id)
    const shouldForceRefresh = forceRefreshIds?.has(pt.checklistId) ?? false
    if (existing && !shouldForceRefresh && editedIds.has(id)) {
      next.push(existing)
    } else if (existing && !shouldForceRefresh) {
      next.push({ ...derived, done: existing.done })
    } else {
      next.push(derived)
    }
  }

  // Keep manually added checklist items
  for (const prev of previousChecklist) {
    if (prev.source === 'manual' && !seenIds.has(prev.id)) {
      next.push(prev)
    }
  }

  return next
}

export function briefToText(brief: readonly BriefField[]): string {
  const lines = ['PROJECT BRIEF', '']
  for (const field of brief) {
    lines.push(`${field.label}: ${field.value}`)
  }
  return lines.join('\n')
}

export function checklistToText(checklist: readonly ChecklistItem[]): string {
  const lines = ['CHECKLIST', '']
  if (checklist.length === 0) {
    lines.push('No checklist items.')
    return lines.join('\n')
  }
  for (const item of checklist) {
    lines.push(`[${item.done ? 'x' : ' '}] ${item.text}`)
  }
  return lines.join('\n')
}

export function questionsToText(questions: readonly Question[]): string {
  if (questions.length === 0) return ''
  // Plain text only: no internal priority labels or client quotes
  return [
    'QUESTIONS FOR CLIENT',
    '',
    ...questions.map((q, idx) => `${idx + 1}. ${q.text}`),
  ].join('\n')
}

export function allToText(
  brief: readonly BriefField[],
  checklist: readonly ChecklistItem[],
  questions: readonly Question[]
): string {
  const sections = [briefToText(brief), checklistToText(checklist)]
  const qText = questionsToText(questions)
  if (qText) sections.push(qText)
  return sections.join('\n\n')
}

export async function copyTextWithFallback(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false

  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  } catch {
    return false
  }
}
