import { describe, expect, it } from 'vitest'
import { CHECKLISTS_BY_TYPE } from '../data/project-types'
import { analyse } from '../analyze'
import type { ChecklistId, Label, ProjectTypeId } from '../types'

export type BenchmarkSplit = 'dev' | 'unseen'

export interface LabelledCase {
  id: string
  split: BenchmarkSplit
  expectedProjectType: ProjectTypeId
  text: string
  /**
   * Labels for every mentioned or expected item. Any checklist item for
   * `expectedProjectType` not listed here is expected to be `'missing'`.
   */
  expected: Partial<Record<ChecklistId, Label>>
}

/**
 * 44 realistic freelance client requests (32 dev + 12 unseen held-out),
 * written and labelled independently of the BriefReady engine output.
 */
export const LABELLED_REQUESTS: readonly LabelledCase[] = [
  // ===================== DEV SET (32) =====================
  // --- Website (10 dev) ---
  {
    id: 'dev-01',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Hi! Can you build a modern website for my flower shop ASAP? We need a contact form too.',
    expected: {
      purpose: 'confirmed',
      feature_form: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
    },
  },
  {
    id: 'dev-02',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'We need a 5 page website for our architecture practice with a Home, Projects, About, Services and Contact page. No blog or shop, but include a gallery and our phone number. Budget is $3,500 and launch by 12 July.',
    expected: {
      purpose: 'confirmed',
      pages: 'confirmed',
      feature_blog: 'not_requested',
      feature_shop: 'not_requested',
      feature_gallery: 'confirmed',
      feature_contact_details: 'confirmed',
      budget: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'dev-03',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Making a website for our animal rescue charity. Don’t forget an enquiry form with name, email and message fields! Maybe a blog later, and we’ll send our logo.',
    expected: {
      purpose: 'confirmed',
      feature_form: 'confirmed',
      form_fields: 'confirmed',
      feature_blog: 'unclear',
      client_assets: 'confirmed',
    },
  },
  {
    id: 'dev-04',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Build a dental clinic site. Show our address and phone number. Actually no online booking shop for now, wait earlier we said maybe a shop so let us confirm later.',
    expected: {
      purpose: 'confirmed',
      feature_contact_details: 'confirmed',
      feature_shop: 'unclear',
    },
  },
  {
    id: 'dev-05',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Need a 1 page landing page for our SaaS waitlist. Figma mockups are ready, and I will write the copy. Include a signup form with work email field. Target date 2026-08-15. Done when forms submit to our CRM and 2 revision rounds pass.',
    expected: {
      purpose: 'confirmed',
      pages: 'confirmed',
      style: 'confirmed',
      client_assets: 'confirmed',
      content: 'confirmed',
      feature_form: 'confirmed',
      form_fields: 'confirmed',
      deadline: 'confirmed',
      definition_of_done: 'confirmed',
    },
  },
  {
    id: 'dev-06',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'BUILD A PORTFOLIO WEBSITE WITH A PHOTO GALLERY. NO SHOP AND NO BLOG. I WILL PROVIDE ALL PHOTOS. MAKE IT LOOK CLEAN AND DELIVER ASAP.',
    expected: {
      purpose: 'confirmed',
      feature_gallery: 'confirmed',
      feature_shop: 'not_requested',
      feature_blog: 'not_requested',
      client_assets: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
    },
  },
  {
    id: 'dev-07',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'We want an online bookstore with checkout and user login accounts. Client will supply product photos. Budget is £3,000, and we want a fresh style.',
    expected: {
      purpose: 'confirmed',
      feature_shop: 'confirmed',
      feature_login: 'confirmed',
      client_assets: 'confirmed',
      budget: 'confirmed',
      style: 'unclear',
    },
  },
  {
    id: 'dev-08',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Need a website for my catering business. We will write all the text and share our email and phone. Not sure about a gallery yet. Want it before next month.',
    expected: {
      purpose: 'confirmed',
      content: 'confirmed',
      feature_contact_details: 'confirmed',
      feature_gallery: 'unclear',
      deadline: 'unclear',
    },
  },
  {
    id: 'dev-09',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Law firm website with Home, Services, Team and Contact pages. No accounts or online shop needed, just an enquiry form. Make it better than our current site. Budget $2,500.',
    expected: {
      purpose: 'confirmed',
      pages: 'confirmed',
      feature_login: 'not_requested',
      feature_shop: 'not_requested',
      feature_form: 'confirmed',
      style: 'unclear',
      budget: 'confirmed',
    },
  },
  {
    id: 'dev-10',
    split: 'dev',
    expectedProjectType: 'website',
    text: 'Roastery website needed. We want a shop to sell beans online. Actually no shop right now, just a contact form and our logo which I will send. Launch by EOW.',
    expected: {
      purpose: 'confirmed',
      feature_shop: 'unclear',
      feature_form: 'confirmed',
      client_assets: 'confirmed',
      deadline: 'confirmed',
    },
  },

  // --- Logo (6 dev) ---
  {
    id: 'dev-11',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Design a logo for our coffee roastery. Minimal wordmark style in forest green and cream. For packaging and menus. Need SVG and PNG files by 5 September.',
    expected: {
      purpose: 'confirmed',
      style: 'confirmed',
      colors: 'confirmed',
      logo_usage: 'confirmed',
      file_formats: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'dev-12',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Need a modern brand logo ASAP for our fintech startup. Maybe dark blue colors, to use on our website and mobile app icon.',
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
      colors: 'unclear',
      logo_usage: 'confirmed',
    },
  },
  {
    id: 'dev-13',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Create a mascot logo for our dog grooming shop targeting local pet owners. Bright orange and white palette, no monochrome versions. For signage and business cards. Budget is $600 with 2 concepts and 2 revisions.',
    expected: {
      purpose: 'confirmed',
      style: 'confirmed',
      audience: 'confirmed',
      colors: 'confirmed',
      logo_usage: 'confirmed',
      budget: 'confirmed',
      definition_of_done: 'confirmed',
    },
  },
  {
    id: 'dev-14',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Make an emblem logo for our indie music label. I have a rough sketch to send. Not sure on colors yet. Need vector source files by 1 August.',
    expected: {
      purpose: 'confirmed',
      style: 'confirmed',
      client_assets: 'confirmed',
      colors: 'unclear',
      file_formats: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'dev-15',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Logo design for a small jewellery brand. Monogram style with a clean look, for website and packaging. Need transparent PNG files, maybe next month.',
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      logo_usage: 'confirmed',
      file_formats: 'confirmed',
      deadline: 'unclear',
    },
  },
  {
    id: 'dev-16',
    split: 'dev',
    expectedProjectType: 'logo',
    text: 'Need a logo for our boxing gym. Wanted red at first, actually no red—use black and neon lime instead. For merch and signage. Budget ₹25,000.',
    expected: {
      purpose: 'confirmed',
      colors: 'unclear',
      logo_usage: 'confirmed',
      budget: 'confirmed',
    },
  },

  // --- App (6 dev) ---
  {
    id: 'dev-17',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Build an iOS and Android fitness app for casual runners. Screens: onboarding, workout feed, and profile. Login with email required. Figma designs are ready. Target launch 2026-09-01 for App Store and Play Store handover.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      audience: 'confirmed',
      core_flows: 'confirmed',
      feature_login: 'confirmed',
      style: 'confirmed',
      client_assets: 'confirmed',
      deadline: 'confirmed',
      definition_of_done: 'confirmed',
    },
  },
  {
    id: 'dev-18',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Develop a booking web app for dental patients. Web only, not iOS or Android. Integrate Stripe payments and push notifications. Maybe admin roles later. Budget is $8,000.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      core_flows: 'confirmed',
      platforms: 'confirmed',
      integrations: 'confirmed',
      budget: 'confirmed',
    },
  },
  {
    id: 'dev-19',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Want to build a mobile habit tracker app quickly with a simple UI. Not sure about user login yet and budget is tight.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      deadline: 'unclear',
      style: 'unclear',
      feature_login: 'unclear',
      budget: 'unclear',
    },
  },
  {
    id: 'dev-20',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Create an Android study flashcard app for college students. Screens: quiz and dashboard. Login required, no Stripe payments needed. Target date 20 July with 2 rounds of revisions.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      audience: 'confirmed',
      core_flows: 'confirmed',
      feature_login: 'confirmed',
      integrations: 'not_requested',
      deadline: 'confirmed',
      definition_of_done: 'confirmed',
    },
  },
  {
    id: 'dev-21',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Need an iPhone app for delivery drivers with an existing API backend. Include user login, actually no login needed after all. Maybe add push notifications.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      integrations: 'unclear',
      feature_login: 'unclear',
    },
  },
  {
    id: 'dev-22',
    split: 'dev',
    expectedProjectType: 'app',
    text: 'Build an iOS appointment app for salon customers. Wireframes in Figma are done, main screen is the booking flow. Launch before 30 August. Do not build Android.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      audience: 'confirmed',
      style: 'confirmed',
      client_assets: 'confirmed',
      core_flows: 'confirmed',
      deadline: 'confirmed',
    },
  },

  // --- Video (6 dev) ---
  {
    id: 'dev-23',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Edit a 60 second vertical 9:16 promo reel. I have 15 minutes of raw footage ready. Add background music and captions. Deliver by 22 July, budget is $500.',
    expected: {
      purpose: 'confirmed',
      duration: 'confirmed',
      aspect_ratio: 'confirmed',
      footage: 'confirmed',
      audio_captions: 'confirmed',
      deadline: 'confirmed',
      budget: 'confirmed',
    },
  },
  {
    id: 'dev-24',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Can you edit my YouTube vlog around 10 minutes long and make it look better soon? Maybe add subtitles.',
    expected: {
      purpose: 'confirmed',
      duration: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
      audio_captions: 'unclear',
    },
  },
  {
    id: 'dev-25',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Need a 2 minute horizontal 16:9 product explainer video. No voiceover, just background music and captions. Final 4K export by 3 August with 2 revision rounds.',
    expected: {
      purpose: 'confirmed',
      duration: 'confirmed',
      aspect_ratio: 'confirmed',
      audio_captions: 'confirmed',
      deadline: 'confirmed',
      definition_of_done: 'confirmed',
    },
  },
  {
    id: 'dev-26',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Edit 3 hours of raw clips into a 5 minute wedding highlight film in landscape format. Include background music, no captions. Budget is €900.',
    expected: {
      purpose: 'confirmed',
      footage: 'confirmed',
      duration: 'confirmed',
      aspect_ratio: 'confirmed',
      audio_captions: 'confirmed',
      budget: 'confirmed',
    },
  },
  {
    id: 'dev-27',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Edit an Instagram Reel, 30 seconds long. We have b-roll footage ready. Add subtitles, no music. Want fast cuts, actually not sure about the pacing style.',
    expected: {
      purpose: 'confirmed',
      duration: 'confirmed',
      footage: 'confirmed',
      audio_captions: 'confirmed',
      style: 'unclear',
    },
  },
  {
    id: 'dev-28',
    split: 'dev',
    expectedProjectType: 'video',
    text: 'Turn our raw webinar recording into a 90 second promo video in 16:9 format with captions. Need it ASAP and budget is tight.',
    expected: {
      purpose: 'confirmed',
      footage: 'confirmed',
      duration: 'confirmed',
      aspect_ratio: 'confirmed',
      audio_captions: 'confirmed',
      deadline: 'unclear',
      budget: 'unclear',
    },
  },

  // --- General (4 dev) ---
  {
    id: 'dev-29',
    split: 'dev',
    expectedProjectType: 'general',
    text: 'Design an investor pitch deck for SaaS founders. Deliverables: Figma and PDF files. We will supply the draft copy and logo. Delivery by 5 August, budget is $1,100.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      deliverables: 'confirmed',
      client_assets: 'confirmed',
      deadline: 'confirmed',
      budget: 'confirmed',
    },
  },
  {
    id: 'dev-30',
    split: 'dev',
    expectedProjectType: 'general',
    text: 'Can you help me with my project quickly? Need a nice modern look.',
    expected: {
      purpose: 'unclear',
      deadline: 'unclear',
      style: 'unclear',
    },
  },
  {
    id: 'dev-31',
    split: 'dev',
    expectedProjectType: 'general',
    text: 'Create an email newsletter template with clean styling. Deliverable: HTML file. Brand assets provided, 1 revision round for sign-off. Not sure about deadline.',
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      deliverables: 'confirmed',
      client_assets: 'confirmed',
      definition_of_done: 'confirmed',
      deadline: 'unclear',
    },
  },
  {
    id: 'dev-32',
    split: 'dev',
    expectedProjectType: 'general',
    text: 'Need an event brochure for conference buyers. Deliverables: print-ready PDF by 19 September. Budget is $750, maybe we can provide photos.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      deliverables: 'confirmed',
      deadline: 'confirmed',
      budget: 'confirmed',
      client_assets: 'unclear',
    },
  },

  // ===================== UNSEEN HELD-OUT SET (12) =====================
  // Keep unseen during rule fixes; evaluate only on final run.
  {
    id: 'unseen-01',
    split: 'unseen',
    expectedProjectType: 'website',
    text: 'Need a 3 page physiotherapy clinic website: Home, Treatments and Contact. Include an intake form with name and phone fields. No login needed. I will send the logo. Budget €1,400 and launch by 10 October.',
    expected: {
      purpose: 'confirmed',
      pages: 'confirmed',
      feature_form: 'confirmed',
      form_fields: 'confirmed',
      feature_login: 'not_requested',
      client_assets: 'confirmed',
      budget: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'unseen-02',
    split: 'unseen',
    expectedProjectType: 'website',
    text: "Build a simple website for my pottery studio quickly. Maybe a gallery too, no shop. Don't forget my email address.",
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
      feature_gallery: 'unclear',
      feature_shop: 'not_requested',
      feature_contact_details: 'confirmed',
    },
  },
  {
    id: 'unseen-03',
    split: 'unseen',
    expectedProjectType: 'website',
    text: 'Real estate website needed with a contact form and my phone number. Not sure how many pages yet. Figma mockups ready, tight budget, launch by 25 November.',
    expected: {
      purpose: 'confirmed',
      feature_form: 'confirmed',
      feature_contact_details: 'confirmed',
      pages: 'unclear',
      style: 'confirmed',
      client_assets: 'confirmed',
      budget: 'unclear',
      deadline: 'confirmed',
    },
  },
  {
    id: 'unseen-04',
    split: 'unseen',
    expectedProjectType: 'website',
    text: 'Make a landing page for our comedy podcast. No login or shop, maybe an enquiry form. We will send cover art, you write the copy. Modern look.',
    expected: {
      purpose: 'confirmed',
      feature_login: 'not_requested',
      feature_shop: 'not_requested',
      feature_form: 'unclear',
      client_assets: 'confirmed',
      content: 'confirmed',
      style: 'unclear',
    },
  },
  {
    id: 'unseen-05',
    split: 'unseen',
    expectedProjectType: 'logo',
    text: 'Logo design for our vegan bakery aimed at local families. Sage green palette for website and packaging stickers. SVG and PDF files by 18 October. Budget is $450.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      colors: 'confirmed',
      logo_usage: 'confirmed',
      file_formats: 'confirmed',
      deadline: 'confirmed',
      budget: 'confirmed',
    },
  },
  {
    id: 'unseen-06',
    split: 'unseen',
    expectedProjectType: 'logo',
    text: "Create a nice clean consultancy logo quickly. Don't forget vector source files, not sure about style yet.",
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      deadline: 'unclear',
      file_formats: 'confirmed',
    },
  },
  {
    id: 'unseen-07',
    split: 'unseen',
    expectedProjectType: 'app',
    text: 'Create an iOS and Android tutor app for high school students. Include onboarding and dashboard screens plus a backend database. No Stripe payments. Budget £6,000, launch 12 November.',
    expected: {
      purpose: 'confirmed',
      platforms: 'confirmed',
      audience: 'confirmed',
      core_flows: 'confirmed',
      integrations: 'confirmed',
      budget: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'unseen-08',
    split: 'unseen',
    expectedProjectType: 'app',
    text: "Make a simple mobile recipe app ASAP. Don't forget user login. Maybe support Android later too. I have our brand logo.",
    expected: {
      purpose: 'confirmed',
      style: 'unclear',
      platforms: 'unclear',
      deadline: 'unclear',
      feature_login: 'confirmed',
      client_assets: 'confirmed',
    },
  },
  {
    id: 'unseen-09',
    split: 'unseen',
    expectedProjectType: 'video',
    text: 'Edit a 45 second vertical 9:16 fitness course promo video from 20 minutes of raw footage. Add music and captions. Budget $350, 2 revision rounds, deliver by 14 October.',
    expected: {
      purpose: 'confirmed',
      duration: 'confirmed',
      aspect_ratio: 'confirmed',
      footage: 'confirmed',
      audio_captions: 'confirmed',
      budget: 'confirmed',
      definition_of_done: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'unseen-10',
    split: 'unseen',
    expectedProjectType: 'video',
    text: 'Can you edit my podcast video clips quickly? No music needed. Maybe 9:16 format, not sure on final runtime yet.',
    expected: {
      purpose: 'confirmed',
      deadline: 'unclear',
      audio_captions: 'not_requested',
      aspect_ratio: 'unclear',
      duration: 'unclear',
    },
  },
  {
    id: 'unseen-11',
    split: 'unseen',
    expectedProjectType: 'general',
    text: 'Create an employee onboarding handbook for new hires. Deliverables: editable document and PDF. We supply the text and logo. 1 revision round for sign-off, deadline 30 October.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      deliverables: 'confirmed',
      client_assets: 'confirmed',
      definition_of_done: 'confirmed',
      deadline: 'confirmed',
    },
  },
  {
    id: 'unseen-12',
    split: 'unseen',
    expectedProjectType: 'general',
    text: 'Need help designing trade show booth banners for corporate buyers. Budget is tight and need delivery soon.',
    expected: {
      purpose: 'confirmed',
      audience: 'confirmed',
      budget: 'unclear',
      deadline: 'unclear',
    },
  },
] as const

const ALL_LABELS: readonly Label[] = ['confirmed', 'unclear', 'missing', 'not_requested']

export interface LabelMetrics {
  label: Label
  tp: number
  fp: number
  fn: number
  precision: number
  recall: number
}

export interface FalseConfirmedItem {
  caseId: string
  projectType: ProjectTypeId
  checklistId: ChecklistId
  expected: Label
  predictedText: string
}

export interface BenchmarkReport {
  totalCases: number
  totalItems: number
  projectTypeAccuracy: number
  projectTypeMismatches: { caseId: string; expected: ProjectTypeId; predicted: ProjectTypeId | null }[]
  perLabel: LabelMetrics[]
  falseConfirmed: FalseConfirmedItem[]
}

export function evaluateBenchmark(cases: readonly LabelledCase[]): BenchmarkReport {
  const counts: Record<Label, { tp: number; fp: number; fn: number }> = {
    confirmed: { tp: 0, fp: 0, fn: 0 },
    unclear: { tp: 0, fp: 0, fn: 0 },
    missing: { tp: 0, fp: 0, fn: 0 },
    not_requested: { tp: 0, fp: 0, fn: 0 },
  }

  let totalItems = 0
  let typeMatches = 0
  const projectTypeMismatches: BenchmarkReport['projectTypeMismatches'] = []
  const falseConfirmed: FalseConfirmedItem[] = []

  for (const item of cases) {
    const result = analyse(item.text)
    if (result.projectType === item.expectedProjectType) {
      typeMatches += 1
    } else {
      projectTypeMismatches.push({
        caseId: item.id,
        expected: item.expectedProjectType,
        predicted: result.projectType,
      })
    }

    const expectedChecklist = CHECKLISTS_BY_TYPE[item.expectedProjectType]
    const predictedById = new Map(result.points.map((p) => [p.checklistId, p]))

    for (const def of expectedChecklist) {
      totalItems += 1
      const expectedLabel: Label = item.expected[def.id] ?? 'missing'
      const predictedPoint = predictedById.get(def.id)
      const predictedLabel: Label = predictedPoint?.label ?? 'missing'

      if (predictedLabel === expectedLabel) {
        counts[expectedLabel].tp += 1
      } else {
        counts[predictedLabel].fp += 1
        counts[expectedLabel].fn += 1
        if (predictedLabel === 'confirmed') {
          falseConfirmed.push({
            caseId: item.id,
            projectType: item.expectedProjectType,
            checklistId: def.id,
            expected: expectedLabel,
            predictedText: predictedPoint?.text ?? '',
          })
        }
      }
    }
  }

  const perLabel: LabelMetrics[] = ALL_LABELS.map((label) => {
    const { tp, fp, fn } = counts[label]
    return {
      label,
      tp,
      fp,
      fn,
      precision: tp + fp === 0 ? 1 : tp / (tp + fp),
      recall: tp + fn === 0 ? 1 : tp / (tp + fn),
    }
  })

  return {
    totalCases: cases.length,
    totalItems,
    projectTypeAccuracy: cases.length === 0 ? 1 : typeMatches / cases.length,
    projectTypeMismatches,
    perLabel,
    falseConfirmed,
  }
}

describe('Labelled benchmark dataset integrity', () => {
  it('contains at least 40 unique realistic requests across dev and unseen splits and valid checklist IDs', () => {
    expect(LABELLED_REQUESTS.length).toBeGreaterThanOrEqual(40)

    const devCases = LABELLED_REQUESTS.filter((c) => c.split === 'dev')
    const unseenCases = LABELLED_REQUESTS.filter((c) => c.split === 'unseen')
    expect(devCases.length).toBeGreaterThanOrEqual(28)
    expect(unseenCases.length).toBeGreaterThanOrEqual(10)

    const seenIds = new Set<string>()
    for (const entry of LABELLED_REQUESTS) {
      expect(seenIds.has(entry.id)).toBe(false)
      seenIds.add(entry.id)
      expect(entry.text.trim().length).toBeGreaterThan(20)

      const validIds = new Set(CHECKLISTS_BY_TYPE[entry.expectedProjectType].map((c) => c.id))
      for (const cid of Object.keys(entry.expected)) {
        expect(validIds.has(cid as ChecklistId), `${entry.id}:${cid}`).toBe(true)
      }
    }
  })
})
