import {
  CLAUSE_RESET_CONJUNCTIONS,
  DOUBT_CUES,
  LIST_JOINERS,
  NEGATED_REQUEST_CUES,
  REFUSAL_CUES,
  REQUEST_CUES,
} from './data/cues'
import { toOriginalSpan } from './normalize'
import type { Clause, ClausePolarity, CueEntry, NormalizedText } from './types'

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function buildPhraseRegex(entries: readonly CueEntry[]): RegExp | null {
  if (entries.length === 0) return null
  const sorted = [...entries].sort((a, b) => b.phrase.length - a.phrase.length)
  return new RegExp(`\\b(?:${sorted.map((e) => escapeRegExp(e.phrase)).join('|')})\\b`, 'g')
}

const DOUBT_RE = buildPhraseRegex(DOUBT_CUES)
const NEGATED_REQUEST_RE = buildPhraseRegex(NEGATED_REQUEST_CUES)
const REFUSAL_RE = buildPhraseRegex(REFUSAL_CUES)
const REQUEST_RE = buildPhraseRegex(REQUEST_CUES)

function firstPhraseMatch(re: RegExp | null, text: string): string | undefined {
  if (!re) return undefined
  re.lastIndex = 0
  const m = re.exec(text)
  return m ? m[0] : undefined
}

function maskPhraseMatches(re: RegExp | null, text: string): { masked: string; firstMatch?: string } {
  if (!re) return { masked: text }
  re.lastIndex = 0
  let firstMatch: string | undefined
  const masked = text.replace(re, (m) => {
    if (!firstMatch) firstMatch = m
    return ' '.repeat(m.length)
  })
  return { masked, firstMatch }
}

function classifyClause(normalizedClause: string): {
  polarity: ClausePolarity
  signal?: string
} {
  // Priority 1: Doubt
  const doubtSignal = firstPhraseMatch(DOUBT_RE, normalizedClause)
  if (doubtSignal) {
    return { polarity: 'doubt', signal: doubtSignal }
  }

  // Mask negated requests (e.g. "don't forget") so they do not trigger refusal cues
  const { masked, firstMatch: negatedRequestSignal } = maskPhraseMatches(
    NEGATED_REQUEST_RE,
    normalizedClause
  )

  // Priority 2: Refusal
  const refusalSignal = firstPhraseMatch(REFUSAL_RE, masked)
  if (refusalSignal) {
    return { polarity: 'refusal', signal: refusalSignal }
  }

  // Priority 3: Request (including negated requests like "don't forget")
  if (negatedRequestSignal) {
    return { polarity: 'request', signal: negatedRequestSignal }
  }
  const requestSignal = firstPhraseMatch(REQUEST_RE, normalizedClause)
  if (requestSignal) {
    return { polarity: 'request', signal: requestSignal }
  }

  return { polarity: 'neutral' }
}

export function splitClauses(norm: NormalizedText): Clause[] {
  const { original, normalized } = norm
  const clauses: Clause[] = []

  const resetSet = new Set(CLAUSE_RESET_CONJUNCTIONS.map((c) => c.toLowerCase()))
  const joinerPattern = [...CLAUSE_RESET_CONJUNCTIONS, ...LIST_JOINERS].map(escapeRegExp).join('|')
  const clauseSplitRe = new RegExp(`(?:(?<!\\d),|,(?!\\d)|\\b(?:${joinerPattern})\\b)`, 'g')
  const sentenceRe = /[^.!?\n;]+/g

  let sentenceIdx = 0
  let clauseCounter = 0
  let sentMatch: RegExpExecArray | null

  while ((sentMatch = sentenceRe.exec(normalized)) !== null) {
    const sentence = sentMatch[0]
    const sentBase = sentMatch.index

    interface RawPiece {
      normStart: number
      normEnd: number
      joinerBefore: Clause['joinerBefore']
    }

    const rawPieces: RawPiece[] = []
    clauseSplitRe.lastIndex = 0
    let last = 0
    let nextJoiner: Clause['joinerBefore'] = 'sentence'
    let splitMatch: RegExpExecArray | null

    while ((splitMatch = clauseSplitRe.exec(sentence)) !== null) {
      rawPieces.push({
        normStart: sentBase + last,
        normEnd: sentBase + splitMatch.index,
        joinerBefore: nextJoiner,
      })

      const token = splitMatch[0].toLowerCase()
      if (token === ',') {
        nextJoiner = 'comma'
      } else if (resetSet.has(token)) {
        nextJoiner = 'reset'
      } else if (token === 'and') {
        nextJoiner = 'and'
      } else {
        nextJoiner = 'or'
      }
      last = splitMatch.index + splitMatch[0].length
    }

    rawPieces.push({
      normStart: sentBase + last,
      normEnd: sentBase + sentence.length,
      joinerBefore: nextJoiner,
    })

    let carried: ClausePolarity = 'neutral'

    for (const piece of rawPieces) {
      if (piece.joinerBefore === 'reset') {
        carried = 'neutral'
      }

      let ns = piece.normStart
      let ne = piece.normEnd
      while (ns < ne && /\s/.test(normalized[ns])) ns++
      while (ne > ns && /\s/.test(normalized[ne - 1])) ne--
      if (ne - ns < 1) continue

      const span = toOriginalSpan(norm, ns, ne)
      if (!span) continue

      const normSlice = normalized.slice(ns, ne)
      const { polarity: ownPolarity, signal } = classifyClause(normSlice)

      // Phrases like "no shop, just our address" or "no blog, only a form" invert a carried refusal
      const isLimitingInclusion: boolean =
        carried === 'refusal' && /^(?:just|only)\b/.test(normSlice) && ownPolarity === 'neutral'
      if (isLimitingInclusion) {
        carried = 'neutral'
      }

      let effectivePolarity: ClausePolarity = isLimitingInclusion ? 'request' : ownPolarity
      let inherited = false

      if (
        !isLimitingInclusion &&
        ownPolarity === 'neutral' &&
        piece.joinerBefore !== 'sentence' &&
        piece.joinerBefore !== 'reset' &&
        carried !== 'neutral'
      ) {
        effectivePolarity = carried
        inherited = true
      }

      if (effectivePolarity !== 'neutral' && !inherited) {
        carried = effectivePolarity
      }

      clauses.push({
        id: `c${clauseCounter++}`,
        sentenceIndex: sentenceIdx,
        text: original.slice(span.start, span.end),
        normalized: normSlice,
        origStart: span.start,
        origEnd: span.end,
        normStart: ns,
        normEnd: ne,
        polarity: effectivePolarity,
        ownPolarity,
        signal,
        inherited,
        joinerBefore: piece.joinerBefore,
      })
    }

    sentenceIdx++
  }

  return clauses
}
