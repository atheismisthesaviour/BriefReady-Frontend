import { describe, expect, it } from 'vitest'
import {
  analyse,
  APP_CHECKLIST,
  GENERAL_CHECKLIST,
  LOGO_CHECKLIST,
  VIDEO_CHECKLIST,
  WEBSITE_CHECKLIST,
} from '../index'
import type { ChecklistId, Point } from '../types'

function findPoint(points: readonly Point[], id: ChecklistId): Point | undefined {
  return points.find((p) => p.checklistId === id)
}

function expectAllEvidenceValid(original: string, points: readonly Point[]): void {
  for (const pt of points) {
    if (pt.label === 'confirmed' && pt.source === 'client_message') {
      expect(pt.evidence.length, `${pt.checklistId}`).toBeGreaterThan(0)
    }
    for (const ev of pt.evidence) {
      expect(original.slice(ev.start, ev.end)).toBe(ev.quote)
    }
  }
}

describe('Project type detection and type-specific checklists', () => {
  it('detects logo projects and uses LOGO_CHECKLIST with logo cues and priorities', () => {
    const input =
      'Design a minimalist logo for my coffee roastery. We need it for packaging and print, with SVG and PNG files in dark green colours.'
    const res = analyse(input)

    expect(res.projectType).toBe('logo')
    expect(res.points).toHaveLength(LOGO_CHECKLIST.length)
    expect(findPoint(res.points, 'purpose')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'logo_usage')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'file_formats')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'colors')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'deadline')?.label).toBe('missing')
    expect(res.questions[0]?.checklistIds).toContain('style')
    expectAllEvidenceValid(input, res.points)
  })

  it('detects app projects and uses APP_CHECKLIST with app cues and priorities', () => {
    const input =
      'Build a mobile app for iOS and Android with user login, a booking dashboard, and push notifications.'
    const res = analyse(input)

    expect(res.projectType).toBe('app')
    expect(res.points).toHaveLength(APP_CHECKLIST.length)
    expect(findPoint(res.points, 'purpose')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'platforms')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'core_flows')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'feature_login')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'integrations')?.label).toBe('confirmed')
    expect(res.questions[0]?.checklistIds).toContain('deadline')
    expectAllEvidenceValid(input, res.points)
  })

  it('handles "Can you edit my video and make it look better?" cleanly as video', () => {
    const input = 'Can you edit my video and make it look better?'
    const res = analyse(input)

    expect(res.projectType).toBe('video')
    expect(res.points).toHaveLength(VIDEO_CHECKLIST.length)
    expect(findPoint(res.points, 'purpose')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'style')?.label).toBe('unclear')
    expect(findPoint(res.points, 'style')?.evidence.some((e) => e.quote.toLowerCase() === 'better')).toBe(true)
    expect(findPoint(res.points, 'footage')?.label).toBe('missing')
    expect(findPoint(res.points, 'duration')?.label).toBe('missing')
    expect(findPoint(res.points, 'deadline')?.label).toBe('missing')

    // High-priority video questions come first (footage, duration, deadline)
    expect(res.questions[0]?.priority).toBe('high')
    expect(res.questions.slice(0, 3).map((q) => q.checklistIds[0])).toEqual([
      'footage',
      'duration',
      'deadline',
    ])
    expect(res.questions.some((q) => q.checklistIds.includes('style') && q.text.includes('better'))).toBe(true)
    expectAllEvidenceValid(input, res.points)
  })

  it('extracts confirmed video specs (footage, duration, aspect ratio, audio/captions)', () => {
    const input =
      'Edit a 60 seconds vertical 9:16 promo video for Reels with captions and background music using our raw footage.'
    const res = analyse(input)

    expect(res.projectType).toBe('video')
    expect(findPoint(res.points, 'footage')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'duration')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'aspect_ratio')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'audio_captions')?.label).toBe('confirmed')
    expectAllEvidenceValid(input, res.points)
  })

  it('falls back to general on weak matches', () => {
    const input = 'Can you help me with my project quickly?'
    const res = analyse(input)

    expect(res.projectType).toBe('general')
    expect(res.points).toHaveLength(GENERAL_CHECKLIST.length)
    expect(findPoint(res.points, 'purpose')?.label).toBe('unclear')
    expect(findPoint(res.points, 'deadline')?.label).toBe('unclear')
    expect(findPoint(res.points, 'deliverables')?.label).toBe('missing')
    expectAllEvidenceValid(input, res.points)
  })

  it('confirms clear general requests with concrete dates and audience', () => {
    const input = 'We need a project proposal for our clients by 20 May.'
    const res = analyse(input)

    expect(res.projectType).toBe('general')
    expect(findPoint(res.points, 'purpose')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'audience')?.label).toBe('confirmed')
    expect(findPoint(res.points, 'deadline')?.label).toBe('confirmed')
    expectAllEvidenceValid(input, res.points)
  })

  it('falls back to general on ties between types', () => {
    const input = 'Build a website and design a logo for my business.'
    const res = analyse(input)

    expect(res.projectType).toBe('general')
    expect(res.points).toHaveLength(GENERAL_CHECKLIST.length)
    expectAllEvidenceValid(input, res.points)
  })

  it('supports manual projectType override regardless of auto-detection', () => {
    const input = 'Can you edit my video and make it look better?'
    const forcedWebsite = analyse(input, { projectType: 'website' })
    expect(forcedWebsite.projectType).toBe('website')
    expect(forcedWebsite.points).toHaveLength(WEBSITE_CHECKLIST.length)

    const forcedGeneral = analyse(input, { projectType: 'general' })
    expect(forcedGeneral.projectType).toBe('general')
    expect(forcedGeneral.points).toHaveLength(GENERAL_CHECKLIST.length)
  })
})
