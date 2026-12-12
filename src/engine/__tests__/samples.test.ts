import { describe, expect, it } from 'vitest'
import {
  analyse,
  runQuoteCheck,
  SAMPLE_REQUESTS,
  TBC,
  VAGUE_WORDS,
} from '../index'
import type { ChecklistId, Point } from '../types'

function byId(points: readonly Point[], id: ChecklistId): Point | undefined {
  return points.find((p) => p.checklistId === id)
}

describe('Engine invariants, options, brief, and 10 sample requests', () => {
  it('is strictly deterministic (identical output and IDs on repeated calls)', () => {
    for (const sample of SAMPLE_REQUESTS) {
      const a = analyse(sample.text)
      const b = analyse(sample.text)
      expect(a).toEqual(b)
    }
  })

  it('respects editable vagueWords option', () => {
    const input = 'Build a website. Make it modern.'
    const defaultRes = analyse(input)
    expect(byId(defaultRes.points, 'style')?.label).toBe('unclear')

    const withoutModern = VAGUE_WORDS.filter((v) => v.term !== 'modern')
    const customRes = analyse(input, { vagueWords: withoutModern })
    expect(byId(customRes.points, 'style')?.label).toBe('missing')
  })

  it('downgrades confirmed points to unclear when quote check fails', () => {
    const original = 'Build a website with a contact form.'
    const forged: Point[] = [
      {
        id: 'pt-feature_form',
        checklistId: 'feature_form',
        label: 'confirmed',
        text: 'Form',
        evidence: [{ quote: 'invented quote', start: 0, end: 8 }],
        source: 'client_message',
      },
      {
        id: 'pt-purpose',
        checklistId: 'purpose',
        label: 'confirmed',
        text: 'Website',
        evidence: [],
        source: 'client_message',
      },
    ]

    const checked = runQuoteCheck(original, forged)
    expect(checked[0].label).toBe('unclear')
    expect(checked[0].evidence).toEqual([])
    expect(checked[1].label).toBe('unclear')
  })

  it('builds brief from Confirmed points only, TBC otherwise, and Not included for refusals', () => {
    const input =
      "Build a website. No blog or shop, but I need a form. Make it modern and fast."
    const res = analyse(input)

    const purposeField = res.brief.find((f) => f.key === 'purpose')
    expect(purposeField?.value).toBe('Website')

    const formField = res.brief.find((f) => f.key === 'feature_form')
    expect(formField?.value).toBe('Form')

    const styleField = res.brief.find((f) => f.key === 'style')
    expect(styleField?.value).toBe(TBC)

    const deadlineField = res.brief.find((f) => f.key === 'deadline')
    expect(deadlineField?.value).toBe(TBC)

    const notIncluded = res.brief.find((f) => f.key === 'not_included')
    expect(notIncluded?.label).toBe('Not included')
    expect(notIncluded?.value).toContain('Blog')
    expect(notIncluded?.value).toContain('Shop')
  })

  it('runs all 10 sample requests with valid evidence slices and non-empty brief/questions', () => {
    expect(SAMPLE_REQUESTS).toHaveLength(10)

    for (const sample of SAMPLE_REQUESTS) {
      const res = analyse(sample.text)
      expect(res.points.length).toBeGreaterThan(0)
      expect(res.brief.length).toBeGreaterThan(0)

      for (const pt of res.points) {
        if (pt.label === 'confirmed' && pt.source === 'client_message') {
          expect(pt.evidence.length, `${sample.id} ${pt.checklistId}`).toBeGreaterThan(0)
        }
        for (const ev of pt.evidence) {
          expect(sample.text.slice(ev.start, ev.end), `${sample.id} ${pt.checklistId}`).toBe(
            ev.quote
          )
        }
      }
    }
  })

  it('checks expected highlights across the 10 samples', () => {
    const s1 = analyse(SAMPLE_REQUESTS[0].text) // Bakery
    expect(byId(s1.points, 'purpose')?.label).toBe('confirmed')
    expect(byId(s1.points, 'style')?.label).toBe('unclear')
    expect(byId(s1.points, 'deadline')?.label).toBe('unclear')
    expect(byId(s1.points, 'pages')?.label).toBe('unclear')

    const s2 = analyse(SAMPLE_REQUESTS[1].text) // Yoga studio
    expect(byId(s2.points, 'pages')?.label).toBe('confirmed')
    expect(byId(s2.points, 'feature_form')?.label).toBe('confirmed')
    expect(byId(s2.points, 'form_fields')?.label).toBe('confirmed')
    expect(byId(s2.points, 'client_assets')?.label).toBe('confirmed')
    expect(byId(s2.points, 'content')?.label).toBe('confirmed')
    expect(byId(s2.points, 'budget')?.label).toBe('confirmed')
    expect(byId(s2.points, 'budget')?.text).toBe('$1,200')
    expect(byId(s2.points, 'deadline')?.label).toBe('confirmed')

    const s3 = analyse(SAMPLE_REQUESTS[2].text) // Clinic
    expect(byId(s3.points, 'feature_blog')?.label).toBe('not_requested')
    expect(byId(s3.points, 'feature_shop')?.label).toBe('not_requested')
    expect(byId(s3.points, 'feature_login')?.label).toBe('not_requested')
    expect(byId(s3.points, 'feature_form')?.label).toBe('confirmed')
    expect(byId(s3.points, 'feature_contact_details')?.label).toBe('confirmed')
    expect(byId(s3.points, 'style')?.label).toBe('confirmed')
    expect(byId(s3.points, 'client_assets')?.label).toBe('confirmed')
    expect(byId(s3.points, 'deadline')?.label).toBe('confirmed')

    const s4 = analyse(SAMPLE_REQUESTS[3].text) // Architect
    expect(byId(s4.points, 'feature_gallery')?.label).toBe('confirmed')
    expect(byId(s4.points, 'feature_blog')?.label).toBe('unclear')
    expect(byId(s4.points, 'feature_form')?.label).toBe('unclear')
    expect(byId(s4.points, 'style')?.label).toBe('unclear')
    expect(byId(s4.points, 'deadline')?.label).toBe('unclear')

    const s5 = analyse(SAMPLE_REQUESTS[4].text) // Cafe contradiction
    expect(byId(s5.points, 'feature_shop')?.label).toBe('unclear')
    expect(byId(s5.points, 'feature_shop')?.evidence.length).toBeGreaterThanOrEqual(2)
    expect(byId(s5.points, 'feature_contact_details')?.label).toBe('confirmed')
    expect(byId(s5.points, 'budget')?.label).toBe('confirmed')
    expect(byId(s5.points, 'budget')?.text).toBe('₹35,000')

    const s6 = analyse(SAMPLE_REQUESTS[5].text) // SaaS landing
    expect(byId(s6.points, 'pages')?.label).toBe('confirmed')
    expect(byId(s6.points, 'style')?.label).toBe('confirmed')
    expect(byId(s6.points, 'feature_form')?.label).toBe('confirmed')
    expect(byId(s6.points, 'form_fields')?.label).toBe('confirmed')
    expect(byId(s6.points, 'feature_login')?.label).toBe('confirmed')
    expect(byId(s6.points, 'deadline')?.label).toBe('confirmed')
    expect(byId(s6.points, 'definition_of_done')?.label).toBe('confirmed')

    const s7 = analyse(SAMPLE_REQUESTS[6].text) // Tutor
    expect(byId(s7.points, 'feature_form')?.label).toBe('confirmed')
    expect(byId(s7.points, 'feature_contact_details')?.label).toBe('confirmed')
    expect(byId(s7.points, 'feature_blog')?.label).toBe('not_requested')
    expect(byId(s7.points, 'budget')?.label).toBe('unclear')

    const s8 = analyse(SAMPLE_REQUESTS[7].text) // Agency short forms
    expect(byId(s8.points, 'pages')?.label).toBe('confirmed')
    expect(byId(s8.points, 'content')?.label).toBe('confirmed')
    expect(byId(s8.points, 'style')?.label).toBe('unclear')

    const s9 = analyse(SAMPLE_REQUESTS[8].text) // Photographer ALL CAPS
    expect(byId(s9.points, 'feature_gallery')?.label).toBe('confirmed')
    expect(byId(s9.points, 'feature_form')?.label).toBe('confirmed')
    expect(byId(s9.points, 'feature_shop')?.label).toBe('not_requested')
    expect(byId(s9.points, 'feature_login')?.label).toBe('not_requested')
    expect(byId(s9.points, 'client_assets')?.label).toBe('confirmed')
    expect(byId(s9.points, 'deadline')?.label).toBe('confirmed')

    const s10 = analyse(SAMPLE_REQUESTS[9].text) // Craft store mixed
    expect(byId(s10.points, 'feature_shop')?.label).toBe('confirmed')
    expect(byId(s10.points, 'feature_gallery')?.label).toBe('unclear')
    expect(byId(s10.points, 'feature_login')?.label).toBe('confirmed')
    expect(byId(s10.points, 'client_assets')?.label).toBe('confirmed')
    expect(byId(s10.points, 'budget')?.label).toBe('confirmed')
    expect(byId(s10.points, 'budget')?.text).toBe('£2,500')
    expect(byId(s10.points, 'style')?.label).toBe('unclear')
  })
})
