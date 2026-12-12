import { describe, expect, it } from 'vitest'
import { analyse, TBC } from '@/src/engine'
import {
  allToText,
  briefToText,
  buildMessageSegments,
  checklistToText,
  questionsToText,
  syncBriefFromPoints,
  syncChecklistFromPoints,
} from '../helpers'

describe('Workspace helpers', () => {
  it('preserves full original text including HTML/script characters as plain text segments', () => {
    const original = '<script>alert("xss")</script> Build a website with a <b>form</b>.'
    const res = analyse(original)
    const segments = buildMessageSegments(original, res.points)

    expect(segments.map((s) => s.text).join('')).toBe(original)
    expect(segments.some((s) => s.text.includes('<script>'))).toBe(true)
  })

  it('handles overlapping evidence spans across multiple points without duplicating characters', () => {
    const original = 'I want a minimal portfolio website with a gallery.'
    const res = analyse(original)
    const segments = buildMessageSegments(original, res.points)

    expect(segments.map((s) => s.text).join('')).toBe(original)
    const multiTagged = segments.find((s) => s.pointIds.length >= 2)
    expect(multiTagged).toBeDefined()
  })

  it('builds the 8 core brief fields, shows budget/constraints only when stated, and keeps refusals in Not included', () => {
    const unstated = analyse('Build a website. No blog.')
    const brief1 = syncBriefFromPoints(unstated.points, [], new Set())
    expect(brief1.map((f) => f.key)).toEqual([
      'purpose',
      'features',
      'client_assets',
      'pages',
      'content',
      'form_fields',
      'style',
      'deadline',
      'not_included',
    ])
    expect(brief1.find((f) => f.key === 'not_included')?.value).toContain('Blog')
    expect(brief1.find((f) => f.key === 'deadline')?.value).toBe(TBC)

    const withBudget = analyse('Build a website. Budget is $1,500.')
    const brief2 = syncBriefFromPoints(withBudget.points, [], new Set())
    expect(brief2.find((f) => f.key === 'budget')?.value).toBe('$1,500')
  })

  it('exports plain text for brief, checklist, questions, and all without internal labels or quotes', () => {
    const res = analyse('Build a website with a form. Make it modern.')
    const brief = syncBriefFromPoints(res.points, [], new Set())
    const checklist = syncChecklistFromPoints(res.points, [], new Set())

    const briefTxt = briefToText(brief)
    expect(briefTxt).toContain('Project: Website')
    expect(briefTxt).toContain('Features: Form')
    expect(briefTxt).not.toContain('**')

    const chkTxt = checklistToText(checklist)
    expect(chkTxt).toContain('[ ] Implement form')

    const qTxt = questionsToText(res.questions)
    expect(qTxt).toContain('1. ')
    expect(qTxt).not.toContain('[high]')
    expect(qTxt).not.toContain('[medium]')
    expect(qTxt).not.toContain('Make it modern')

    const allTxt = allToText(brief, checklist, res.questions)
    expect(allTxt).toContain('PROJECT BRIEF')
    expect(allTxt).toContain('CHECKLIST')
    expect(allTxt).toContain('QUESTIONS FOR CLIENT')
  })
})
