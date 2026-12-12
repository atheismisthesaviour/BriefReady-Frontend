import { describe, expect, it } from 'vitest'
import { analyze, WEBSITE_CHECKLIST } from '../index'
import type { ChecklistId, Point } from '../types'

function findPoint(points: readonly Point[], checklistId: ChecklistId): Point | undefined {
  return points.find((p) => p.checklistId === checklistId)
}

function expectValidEvidence(original: string, point: Point): void {
  if (point.label === 'confirmed' && point.source === 'client_message') {
    expect(point.evidence.length).toBeGreaterThan(0)
  }
  for (const ev of point.evidence) {
    expect(ev.quote.trim().length).toBeGreaterThan(0)
    expect(original.slice(ev.start, ev.end)).toBe(ev.quote)
  }
}

describe('BriefReady engine contract (TDD)', () => {
  describe('Case A: mixed confirmed, unclear, and missing details', () => {
    const input =
      'Build a website. It should have a form and my contact details. I will send the logo. Do it quickly, and make it modern.'

    it('identifies projectType and labels confirmed, unclear, and missing checklist items with exact evidence', () => {
      const result = analyze(input)

      expect(result.projectType).toBe('website')

      const confirmedIds: ChecklistId[] = [
        'purpose',
        'feature_form',
        'feature_contact_details',
        'client_assets',
      ]
      for (const id of confirmedIds) {
        const pt = findPoint(result.points, id)
        expect(pt, `Expected point for ${id}`).toBeDefined()
        expect(pt?.label).toBe('confirmed')
        expect(pt?.source).toBe('client_message')
        if (pt) expectValidEvidence(input, pt)
      }

      const deadlinePt = findPoint(result.points, 'deadline')
      expect(deadlinePt?.label).toBe('unclear')
      expect(deadlinePt?.evidence.some((e) => e.quote.toLowerCase().includes('quickly'))).toBe(true)
      if (deadlinePt) expectValidEvidence(input, deadlinePt)

      const stylePt = findPoint(result.points, 'style')
      expect(stylePt?.label).toBe('unclear')
      expect(stylePt?.evidence.some((e) => e.quote.toLowerCase().includes('modern'))).toBe(true)
      if (stylePt) expectValidEvidence(input, stylePt)

      for (const missingId of ['pages', 'content', 'form_fields'] as const) {
        const pt = findPoint(result.points, missingId)
        expect(pt, `Expected missing point for ${missingId}`).toBeDefined()
        expect(pt?.label).toBe('missing')
        expect(pt?.evidence).toEqual([])
      }

      // Every point with evidence must match input.slice(start, end)
      for (const pt of result.points) {
        expectValidEvidence(input, pt)
      }
    })

    it('orders top questions: content for site & form, number of pages, deadline, style with example sites', () => {
      const result = analyze(input)

      expect(result.questions.length).toBeGreaterThanOrEqual(4)
      for (const q of result.questions) {
        expect(q.origin).toBe('rule')
      }

      const [q1, q2, q3, q4] = result.questions
      expect(q1.checklistIds.some((id) => id === 'content' || id === 'form_fields')).toBe(true)
      expect(q2.checklistIds).toContain('pages')
      expect(q3.checklistIds).toContain('deadline')
      expect(q4.checklistIds).toContain('style')
    })
  })

  describe('Case B: refusal list + but reset + doubt hedge', () => {
    const input = "I don't want a blog, a shop or a login, but I need a form, and maybe a gallery later."

    it('marks refused list items as not_requested, form as confirmed, and gallery as unclear', () => {
      const result = analyze(input)

      for (const refusedId of ['feature_blog', 'feature_shop', 'feature_login'] as const) {
        const pt = findPoint(result.points, refusedId)
        expect(pt, `Expected not_requested point for ${refusedId}`).toBeDefined()
        expect(pt?.label).toBe('not_requested')
        if (pt) expectValidEvidence(input, pt)
      }

      const formPt = findPoint(result.points, 'feature_form')
      expect(formPt?.label).toBe('confirmed')
      if (formPt) expectValidEvidence(input, formPt)

      const galleryPt = findPoint(result.points, 'feature_gallery')
      expect(galleryPt?.label).toBe('unclear')
      if (galleryPt) expectValidEvidence(input, galleryPt)
    })
  })

  describe('Case C: edge cases', () => {
    it('handles empty input without inventing anything', () => {
      const result = analyze('')
      expect(result.projectType).toBeNull()
      expect(result.points.length).toBe(WEBSITE_CHECKLIST.length)
      expect(result.points.every((p) => p.label === 'missing')).toBe(true)
      expect(result.points.every((p) => p.evidence.length === 0)).toBe(true)
    })

    it('handles emoji-only input without inventing anything', () => {
      const result = analyze('🚀✨💡')
      expect(result.projectType).toBeNull()
      expect(result.points.length).toBe(WEBSITE_CHECKLIST.length)
      expect(result.points.every((p) => p.label === 'missing')).toBe(true)
    })

    it('handles curly apostrophes in refusals and negated requests', () => {
      const input = 'Build a website. I don’t want a blog, but don’t forget a form.'
      const result = analyze(input)

      expect(findPoint(result.points, 'feature_blog')?.label).toBe('not_requested')
      expect(findPoint(result.points, 'feature_form')?.label).toBe('confirmed')
      for (const pt of result.points) expectValidEvidence(input, pt)
    })

    it('handles ALL CAPS input while preserving exact uppercase evidence slices', () => {
      const input = 'BUILD A WEBSITE WITH A FORM AND CONTACT DETAILS. NEED IT ASAP.'
      const result = analyze(input)

      expect(result.projectType).toBe('website')
      expect(findPoint(result.points, 'feature_form')?.label).toBe('confirmed')
      expect(findPoint(result.points, 'feature_contact_details')?.label).toBe('confirmed')
      const deadlinePt = findPoint(result.points, 'deadline')
      expect(deadlinePt?.label).toBe('unclear')
      expect(deadlinePt?.evidence.some((e) => e.quote.includes('ASAP'))).toBe(true)
      for (const pt of result.points) expectValidEvidence(input, pt)
    })

    it('flags ASAP as unclear deadline', () => {
      const input = 'Build a website ASAP.'
      const result = analyze(input)
      const deadlinePt = findPoint(result.points, 'deadline')
      expect(deadlinePt?.label).toBe('unclear')
      if (deadlinePt) expectValidEvidence(input, deadlinePt)
    })

    it('treats "don\'t forget the form" as a confirmed request', () => {
      const input = "Build a website. Don't forget the form."
      const result = analyze(input)
      const formPt = findPoint(result.points, 'feature_form')
      expect(formPt?.label).toBe('confirmed')
      if (formPt) expectValidEvidence(input, formPt)
    })

    it('treats "not sure about a blog" as unclear', () => {
      const input = 'Build a website. Not sure about a blog.'
      const result = analyze(input)
      const blogPt = findPoint(result.points, 'feature_blog')
      expect(blogPt?.label).toBe('unclear')
      if (blogPt) expectValidEvidence(input, blogPt)
    })

    it('treats "no login needed" as not_requested', () => {
      const input = 'Build a website. No login needed.'
      const result = analyze(input)
      const loginPt = findPoint(result.points, 'feature_login')
      expect(loginPt?.label).toBe('not_requested')
      if (loginPt) expectValidEvidence(input, loginPt)
    })

    it('labels a request followed by a contradiction as unclear and keeps both quotes', () => {
      const input = 'Build a website. I need a blog. Actually, no blog.'
      const result = analyze(input)
      const blogPt = findPoint(result.points, 'feature_blog')
      expect(blogPt?.label).toBe('unclear')
      expect(blogPt?.evidence.length).toBeGreaterThanOrEqual(2)
      if (blogPt) expectValidEvidence(input, blogPt)
    })

    it('handles 10,000-character input cleanly and maintains exact slice offsets', () => {
      const filler = 'More context about our business. '.repeat(310)
      const input = `${filler}Build a website with a contact form.`
      expect(input.length).toBeGreaterThanOrEqual(10000)

      const result = analyze(input)
      expect(result.projectType).toBe('website')
      expect(findPoint(result.points, 'feature_form')?.label).toBe('confirmed')
      for (const pt of result.points) expectValidEvidence(input, pt)
    })

    it('treats HTML or script text as plain text without breaking offsets', () => {
      const input = '<script>alert("xss")</script> Build a website with a <b>form</b>.'
      const result = analyze(input)

      expect(result.projectType).toBe('website')
      const formPt = findPoint(result.points, 'feature_form')
      expect(formPt?.label).toBe('confirmed')
      for (const pt of result.points) {
        expectValidEvidence(input, pt)
      }
    })
  })
})
