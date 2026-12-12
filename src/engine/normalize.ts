import type { NormalizedText, ShortFormEntry } from './types'

const APOSTROPHE_CHARS = new Set(['\u2019', '\u2018', '\u02bc', '\u2032'])

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function normalizeText(
  original: string,
  shortForms: Readonly<Record<string, ShortFormEntry>>
): NormalizedText {
  const baseChars: string[] = []
  const baseStart: number[] = []
  const baseEnd: number[] = []

  for (let i = 0; i < original.length; i++) {
    const ch = original[i]
    let normCh: string
    if (APOSTROPHE_CHARS.has(ch)) {
      normCh = "'"
    } else if (ch === '\r') {
      normCh = ' '
    } else {
      const lower = ch.toLowerCase()
      normCh = lower.length === 1 ? lower : lower[0]
    }
    baseChars.push(normCh)
    baseStart.push(i)
    baseEnd.push(i + 1)
  }

  const baseStr = baseChars.join('')
  const keys = Object.keys(shortForms).sort((a, b) => b.length - a.length)
  if (keys.length === 0 || baseStr.length === 0) {
    return {
      original,
      normalized: baseStr,
      mapStart: baseStart,
      mapEnd: baseEnd,
    }
  }

  const pattern = new RegExp(`(^|[^a-z0-9])(${keys.map(escapeRegExp).join('|')})(?=[^a-z0-9]|$)`, 'g')
  const outChars: string[] = []
  const mapStart: number[] = []
  const mapEnd: number[] = []

  let cursor = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(baseStr)) !== null) {
    const prefix = match[1]
    const term = match[2]
    const termStart = match.index + prefix.length
    const termEnd = termStart + term.length

    for (let i = cursor; i < termStart; i++) {
      outChars.push(baseStr[i])
      mapStart.push(baseStart[i])
      mapEnd.push(baseEnd[i])
    }

    const entry = shortForms[term]
    const replacement = entry ? entry.expanded : term
    const origTermStart = baseStart[termStart]
    const origTermEnd = baseEnd[termEnd - 1]

    for (let j = 0; j < replacement.length; j++) {
      outChars.push(replacement[j])
      mapStart.push(origTermStart)
      mapEnd.push(origTermEnd)
    }

    cursor = termEnd
    if (match[0].length === 0) pattern.lastIndex++
  }

  for (let i = cursor; i < baseStr.length; i++) {
    outChars.push(baseStr[i])
    mapStart.push(baseStart[i])
    mapEnd.push(baseEnd[i])
  }

  return {
    original,
    normalized: outChars.join(''),
    mapStart,
    mapEnd,
  }
}

export function toOriginalSpan(
  norm: NormalizedText,
  normStart: number,
  normEnd: number
): { start: number; end: number } | null {
  const { normalized, mapStart, mapEnd } = norm
  let s = Math.max(0, normStart)
  let e = Math.min(normalized.length, normEnd)

  while (s < e && /\s/.test(normalized[s])) s++
  while (e > s && /\s/.test(normalized[e - 1])) e--

  if (s >= e || s >= mapStart.length || e - 1 >= mapEnd.length) {
    return null
  }

  return {
    start: mapStart[s],
    end: mapEnd[e - 1],
  }
}
