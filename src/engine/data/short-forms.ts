import type { ShortFormEntry } from '../types'

export const SHORT_FORMS: Readonly<Record<string, ShortFormEntry>> = {
  asap: { short: 'ASAP', expanded: 'as soon as possible', checklistId: 'deadline' },
  etc: { short: 'etc.', expanded: 'et cetera (and other items)', checklistId: 'purpose' },
  seo: { short: 'SEO', expanded: 'search engine optimisation' },
  cms: { short: 'CMS', expanded: 'content management system', checklistId: 'content' },
  ui: { short: 'UI', expanded: 'user interface', checklistId: 'style' },
  ux: { short: 'UX', expanded: 'user experience', checklistId: 'style' },
  eod: { short: 'EOD', expanded: 'end of day', checklistId: 'deadline' },
  eow: { short: 'EOW', expanded: 'end of week', checklistId: 'deadline' },
  mvp: { short: 'MVP', expanded: 'minimum viable product', checklistId: 'purpose' },
  tbd: { short: 'TBD', expanded: 'to be decided' },
} as const
