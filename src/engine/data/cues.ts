import type { CueEntry } from '../types'

export const NEGATED_REQUEST_CUES: readonly CueEntry[] = [
  { phrase: "don't forget", kind: 'negated_request' },
  { phrase: 'do not forget', kind: 'negated_request' },
  { phrase: "don't miss", kind: 'negated_request' },
  { phrase: 'do not miss', kind: 'negated_request' },
  { phrase: "don't skip", kind: 'negated_request' },
  { phrase: 'make sure', kind: 'negated_request' },
  { phrase: 'be sure to', kind: 'negated_request' },
] as const

export const REFUSAL_CUES: readonly CueEntry[] = [
  { phrase: "don't want", kind: 'refusal' },
  { phrase: 'do not want', kind: 'refusal' },
  { phrase: "don't need", kind: 'refusal' },
  { phrase: 'do not need', kind: 'refusal' },
  { phrase: "doesn't need", kind: 'refusal' },
  { phrase: "won't need", kind: 'refusal' },
  { phrase: "won't", kind: 'refusal' },
  { phrase: "don't have", kind: 'refusal' },
  { phrase: 'do not have', kind: 'refusal' },
  { phrase: 'no need', kind: 'refusal' },
  { phrase: 'not needed', kind: 'refusal' },
  { phrase: 'not required', kind: 'refusal' },
  { phrase: 'not necessary', kind: 'refusal' },
  { phrase: 'not interested', kind: 'refusal' },
  { phrase: 'without', kind: 'refusal' },
  { phrase: 'skip', kind: 'refusal' },
  { phrase: 'exclude', kind: 'refusal' },
  { phrase: 'no', kind: 'refusal' },
] as const

export const DOUBT_CUES: readonly CueEntry[] = [
  { phrase: 'maybe', kind: 'doubt' },
  { phrase: 'might', kind: 'doubt' },
  { phrase: 'possibly', kind: 'doubt' },
  { phrase: 'perhaps', kind: 'doubt' },
  { phrase: 'if possible', kind: 'doubt' },
  { phrase: 'nice to have', kind: 'doubt' },
  { phrase: 'not sure', kind: 'doubt' },
  { phrase: 'unsure', kind: 'doubt' },
  { phrase: 'optional', kind: 'doubt' },
  { phrase: 'probably', kind: 'doubt' },
  { phrase: 'later', kind: 'doubt' },
  { phrase: 'someday', kind: 'doubt' },
  { phrase: 'eventually', kind: 'doubt' },
] as const

export const REQUEST_CUES: readonly CueEntry[] = [
  { phrase: 'need', kind: 'request' },
  { phrase: 'needs', kind: 'request' },
  { phrase: 'want', kind: 'request' },
  { phrase: 'wants', kind: 'request' },
  { phrase: 'must', kind: 'request' },
  { phrase: 'should', kind: 'request' },
  { phrase: 'require', kind: 'request' },
  { phrase: 'requires', kind: 'request' },
  { phrase: 'include', kind: 'request' },
  { phrase: 'build', kind: 'request' },
  { phrase: 'create', kind: 'request' },
  { phrase: 'design', kind: 'request' },
  { phrase: 'edit', kind: 'request' },
  { phrase: 'develop', kind: 'request' },
  { phrase: 'make', kind: 'request' },
  { phrase: 'add', kind: 'request' },
  { phrase: 'will', kind: 'request' },
  { phrase: "i'll", kind: 'request' },
  { phrase: "we'll", kind: 'request' },
  { phrase: 'send', kind: 'request' },
  { phrase: 'provide', kind: 'request' },
  { phrase: 'supply', kind: 'request' },
  { phrase: 'have', kind: 'request' },
  { phrase: 'has', kind: 'request' },
  { phrase: 'have to', kind: 'request' },
  { phrase: 'has to', kind: 'request' },
] as const

export const CLAUSE_RESET_CONJUNCTIONS: readonly string[] = [
  'but',
  'however',
  'though',
  'although',
  'except',
] as const

export const LIST_JOINERS: readonly string[] = ['and', 'or'] as const
