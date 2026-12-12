import { analyse, collectVagueMatches } from './analyze'
import { SHORT_FORMS } from './data/short-forms'
import { VAGUE_WORDS } from './data/vague-words'
import { normalizeText } from './normalize'
import { splitClauses } from './split-clauses'
import type { AnalyzeOptions, ChecklistId, Label, Point, Question } from './types'

export function applyClientReply(
  points: readonly Point[],
  question: Question,
  rawAnswer: string,
  options: AnalyzeOptions = {}
): Point[] {
  const answer = rawAnswer.trim()
  if (!answer || question.checklistIds.length === 0) {
    return [...points]
  }

  const shortForms = options.shortForms ?? SHORT_FORMS
  const vagueWords = options.vagueWords ?? VAGUE_WORDS

  const norm = normalizeText(answer, shortForms)
  const clauses = splitClauses(norm)
  const vagueMatches = collectVagueMatches(norm, vagueWords)

  const hasDoubt = clauses.some((c) => c.polarity === 'doubt')
  const hasRefusal = clauses.some((c) => c.polarity === 'refusal')
  const hasRequest = clauses.some((c) => c.polarity === 'request')

  const replyAnalysis = analyse(answer, options)
  const targetSet = new Set<ChecklistId>(question.checklistIds)
  const matchedInReply = new Map<ChecklistId, Point>()

  for (const pt of replyAnalysis.points) {
    if (targetSet.has(pt.checklistId) && pt.label !== 'missing') {
      matchedInReply.set(pt.checklistId, pt)
    }
  }

  const replyEvidence = [{ quote: answer, start: 0, end: answer.length }]

  let fallbackLabel: Label
  if (hasDoubt || vagueMatches.length > 0) {
    fallbackLabel = 'unclear'
  } else if (hasRefusal && !hasRequest) {
    fallbackLabel = 'not_requested'
  } else {
    fallbackLabel = 'confirmed'
  }

  const updatedIds = new Set<ChecklistId>()
  const nextPoints = points.map((pt) => {
    if (!targetSet.has(pt.checklistId)) {
      return pt
    }

    const matched = matchedInReply.get(pt.checklistId)
    if (matchedInReply.size > 0 && !matched) {
      // For merged questions (e.g. content + form_fields), only update the topic answered
      return pt
    }

    updatedIds.add(pt.checklistId)

    let nextLabel: Label = fallbackLabel
    if (matched) {
      if (hasDoubt || vagueMatches.some((v) => v.entry.checklistId === pt.checklistId)) {
        nextLabel = 'unclear'
      } else if (matched.label === 'not_requested') {
        nextLabel = 'not_requested'
      } else {
        nextLabel = fallbackLabel
      }
    }

    return {
      ...pt,
      label: nextLabel,
      text: answer,
      evidence: replyEvidence,
      source: 'client_reply' as const,
    }
  })

  // If a target checklistId wasn't in points (e.g. deleted by user earlier), add it
  for (const cid of question.checklistIds) {
    if (updatedIds.has(cid)) continue
    if (matchedInReply.size > 0 && !matchedInReply.has(cid)) continue

    nextPoints.push({
      id: `pt-${cid}`,
      checklistId: cid,
      label: fallbackLabel,
      text: answer,
      evidence: replyEvidence,
      source: 'client_reply',
    })
  }

  return nextPoints
}
