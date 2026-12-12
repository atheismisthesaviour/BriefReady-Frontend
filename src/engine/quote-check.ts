import type { Evidence, Point } from './types'

export function isValidEvidence(original: string, ev: Evidence): boolean {
  return (
    Number.isInteger(ev.start) &&
    Number.isInteger(ev.end) &&
    ev.start >= 0 &&
    ev.end <= original.length &&
    ev.start < ev.end &&
    ev.quote.trim().length > 0 &&
    original.slice(ev.start, ev.end) === ev.quote
  )
}

export function runQuoteCheck(original: string, points: readonly Point[]): Point[] {
  return points.map((point) => {
    const validEvidence = point.evidence.filter((ev) => isValidEvidence(original, ev))
    if (point.label !== 'confirmed') {
      return {
        ...point,
        evidence: validEvidence,
      }
    }

    const allValid = validEvidence.length > 0 && validEvidence.length === point.evidence.length
    if (allValid) {
      return point
    }

    return {
      ...point,
      label: 'unclear',
      evidence: validEvidence,
    }
  })
}
