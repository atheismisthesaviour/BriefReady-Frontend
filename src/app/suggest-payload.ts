import { ALL_CHECKLIST_ITEMS } from '@/src/engine'
import type { ChecklistId, Label, Point, Priority, ProjectTypeId } from '@/src/engine'

export const VALID_PROJECT_TYPE_IDS: readonly ProjectTypeId[] = [
  'website',
  'logo',
  'app',
  'video',
  'general',
]

export const VALID_LABELS: readonly Label[] = [
  'confirmed',
  'unclear',
  'missing',
  'not_requested',
]

export const VALID_PRIORITIES: readonly Priority[] = ['high', 'medium', 'low']

export const PROJECT_TYPE_ID_SET: ReadonlySet<string> = new Set<string>(VALID_PROJECT_TYPE_IDS)
export const LABEL_SET: ReadonlySet<string> = new Set<string>(VALID_LABELS)
export const PRIORITY_SET: ReadonlySet<string> = new Set<string>(VALID_PRIORITIES)
export const CHECKLIST_ID_SET: ReadonlySet<string> = new Set<string>(
  ALL_CHECKLIST_ITEMS.map((item) => item.id)
)

export const MAX_SUGGEST_ITEMS = 30

export interface SuggestQuestionInputItem {
  checklistId: ChecklistId
  label: Label
}

export interface SuggestQuestionsRequestPayload {
  projectType: ProjectTypeId
  items: SuggestQuestionInputItem[]
}

export interface SuggestedQuestionItem {
  id: string
  text: string
  priority: Priority
}

export interface SuggestQuestionsSuccessResponse {
  suggestions: SuggestedQuestionItem[]
}

export function buildSuggestQuestionsPayload(
  projectType: ProjectTypeId | null,
  points: readonly Pick<Point, 'checklistId' | 'label'>[]
): SuggestQuestionsRequestPayload {
  const safeProjectType: ProjectTypeId =
    projectType !== null && PROJECT_TYPE_ID_SET.has(projectType) ? projectType : 'general'

  const seen = new Set<string>()
  const items: SuggestQuestionInputItem[] = []

  for (const point of points) {
    if (!CHECKLIST_ID_SET.has(point.checklistId) || !LABEL_SET.has(point.label)) {
      continue
    }
    const key = `${point.checklistId}:${point.label}`
    if (seen.has(key)) continue
    seen.add(key)
    items.push({
      checklistId: point.checklistId,
      label: point.label,
    })
    if (items.length >= MAX_SUGGEST_ITEMS) break
  }

  return {
    projectType: safeProjectType,
    items,
  }
}
