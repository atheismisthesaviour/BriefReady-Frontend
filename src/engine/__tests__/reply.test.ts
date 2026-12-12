import { describe, expect, it } from 'vitest'
import { analyse, applyClientReply } from '../index'
import type { Point, Question } from '../types'

function findPoint(points: readonly Point[], checklistId: string): Point | undefined {
  return points.find((p) => p.checklistId === checklistId)
}

describe('Reply loop (applyClientReply)', () => {
  const baseMessage = 'Build a website. It should have a form.'

  it('marks a clear answer as Confirmed with source client_reply quoting the answer', () => {
    const analysis = analyse(baseMessage)
    const pagesQ: Question = analysis.questions.find((q) => q.checklistIds.includes('pages'))!
    expect(pagesQ).toBeDefined()

    const updated = applyClientReply(analysis.points, pagesQ, '5 pages: Home, About, Services, Pricing, Contact')
    const pagesPt = findPoint(updated, 'pages')

    expect(pagesPt?.label).toBe('confirmed')
    expect(pagesPt?.source).toBe('client_reply')
    expect(pagesPt?.text).toBe('5 pages: Home, About, Services, Pricing, Contact')
    expect(pagesPt?.evidence).toEqual([
      {
        quote: '5 pages: Home, About, Services, Pricing, Contact',
        start: 0,
        end: '5 pages: Home, About, Services, Pricing, Contact'.length,
      },
    ])
    // Unrelated points stay untouched
    expect(findPoint(updated, 'feature_form')?.source).toBe('client_message')
  })

  it('keeps "maybe 5 pages" as Unclear via doubt rules', () => {
    const analysis = analyse(baseMessage)
    const pagesQ: Question = analysis.questions.find((q) => q.checklistIds.includes('pages'))!

    const updated = applyClientReply(analysis.points, pagesQ, 'maybe 5 pages')
    const pagesPt = findPoint(updated, 'pages')

    expect(pagesPt?.label).toBe('unclear')
    expect(pagesPt?.source).toBe('client_reply')
    expect(pagesPt?.evidence[0]?.quote).toBe('maybe 5 pages')
  })

  it('marks a refusal reply like "no blog needed" as Not requested', () => {
    const analysis = analyse(baseMessage)
    const blogQ: Question = analysis.questions.find((q) => q.checklistIds.includes('feature_blog'))!

    const updated = applyClientReply(analysis.points, blogQ, 'no blog needed')
    const blogPt = findPoint(updated, 'feature_blog')

    expect(blogPt?.label).toBe('not_requested')
    expect(blogPt?.source).toBe('client_reply')
  })

  it('keeps vague replies like "ASAP" or "modern" as Unclear', () => {
    const analysis = analyse(baseMessage)
    const deadlineQ: Question = analysis.questions.find((q) => q.checklistIds.includes('deadline'))!

    const updated = applyClientReply(analysis.points, deadlineQ, 'ASAP')
    const deadlinePt = findPoint(updated, 'deadline')

    expect(deadlinePt?.label).toBe('unclear')
    expect(deadlinePt?.source).toBe('client_reply')
  })
})
