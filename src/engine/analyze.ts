import { WEBSITE_CHECKLIST } from './data/checklist'
import { CHECKLISTS_BY_TYPE, PROJECT_TYPES } from './data/project-types'
import { SHORT_FORMS } from './data/short-forms'
import { VAGUE_WORDS } from './data/vague-words'
import { normalizeText, toOriginalSpan } from './normalize'
import { runQuoteCheck } from './quote-check'
import { splitClauses } from './split-clauses'
import type {
  Analysis,
  AnalyzeOptions,
  BriefField,
  ChecklistId,
  ChecklistItemDef,
  Clause,
  ClausePolarity,
  Evidence,
  Label,
  Point,
  Priority,
  ProjectTypeId,
  Question,
  VagueWordEntry,
} from './types'

export const TBC = 'To be confirmed'

interface Observation {
  checklistId: ChecklistId
  label: Label
  summary: string
  evidence: Evidence
}

interface VagueMatch {
  entry: VagueWordEntry
  evidence: Evidence
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function polarityToLabel(polarity: ClausePolarity): Label {
  if (polarity === 'request') return 'confirmed'
  if (polarity === 'refusal') return 'not_requested'
  return 'unclear'
}

const PROJECT_TYPE_RE =
  /\b(landing page|e-?commerce (?:site|store|website)|online store|web ?app|mobile app|ios app|android app|portfolio (?:site|website)|website|web site|logo|logomark|wordmark|brand identity|video|youtube video|promo video|explainer video|reel|reels|footage|application|app)\b/i
const STANDALONE_SITE_RE = /\bsite\b/i
const EXCLUDED_SITE_CONTEXT_RE = /\b(?:current|existing|old|previous|example|reference|similar)\s+site\b/i

const PAGE_COUNT_RE =
  /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]+pages?\b/i
const NAMED_PAGE_RE =
  /\b(home|homepage|about(?: us)?|contact(?: us)?|services?|pricing|blog|portfolio|gallery|faq|shop|team|careers|menu|products?|landing|checkout|privacy|terms)\s+(?:pages?|sections?)\b/gi
const VAGUE_PAGES_RE = /\b(a few|some|several|a couple(?: of)?|multiple|many)\s+pages?\b|\bpages?\b/i

const FEATURE_PATTERNS: readonly { id: ChecklistId; label: string; re: RegExp }[] = [
  {
    id: 'feature_form',
    label: 'Form',
    re: /\b(?:(?:contact|enquiry|inquiry|lead|booking|signup|sign[- ]up)\s+)?forms?\b/i,
  },
  {
    id: 'feature_contact_details',
    label: 'Contact details',
    re: /\b(?:contact details|contact info(?:rmation)?|phone number|email address|(?:our|my) address|address and phone)\b/i,
  },
  {
    id: 'feature_blog',
    label: 'Blog',
    re: /\b(?:blog|articles|news section)\b/i,
  },
  {
    id: 'feature_shop',
    label: 'Shop',
    re: /\b(?:shop|online store|e-?commerce|storefront|product catalog(?:ue)?|shopping cart|checkout|sell\s+[a-z]+\s+online)\b/i,
  },
  {
    id: 'feature_login',
    label: 'Login',
    re: /\b(?:log\s?in|sign\s?in|sign\s?up(?!\s+form)|user accounts?|registration|authentication)\b/i,
  },
  {
    id: 'feature_gallery',
    label: 'Gallery',
    re: /\b(?:gallery|photo showcase|portfolio grid|image gallery)\b/i,
  },
]

const FORM_FIELDS_RE =
  /\b(?:form fields?|fields? (?:in|on|for) the form|(?:name|email|phone|message|work email|preferred class)[^.!?\n;]*\bfields?\b|submissions? (?:go|sent)|what (?:should|does) the form ask)\b/i

const CONTENT_CONFIRMED_RE =
  /\b(?:(?:write|provide|supply|send|update)\s+(?:the\s+|our\s+)?(?:content|copy|written text)|content management system|\bcms\b)\b/i
const CONTENT_MENTION_RE = /\b(?:content|copy|written text)\b/i

const STYLE_CONCRETE_RE =
  /\b(?:brand guidelines?|figma|mockups?|wireframes?|design files?|style guide|brand colou?rs?|example sites?|reference sites?|reference videos?|wordmark|logomark|emblem|monogram|mascot)\b/i
const STYLE_MENTION_RE =
  /\b(?:style|look|aesthetic|visuals?|pacing|color grad(?:e|ing)|transitions?)\b|\b(?:ui|ux|graphic)\s+design\b/i

const MONTHS =
  '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'

const DEADLINE_CONCRETE_PATTERNS: readonly RegExp[] = [
  new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTHS}(?:\\s+\\d{4})?\\b`, 'i'),
  new RegExp(`\\b${MONTHS}\\s+\\d{1,2}(?:st|nd|rd|th)?(?:,?\\s+\\d{4})?\\b`, 'i'),
  /\b\d{4}-\d{2}-\d{2}\b/,
  /\b\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\b/,
  /\b(?:by|before|on|until)\s+(?:next\s+)?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|end of (?:the )?(?:week|month|year))\b/i,
  /\b(?:in|within)\s+(?:\d+|one|two|three|four|five|six|ten)\s+(?:days?|weeks?|months?)\b/i,
]

const CLIENT_ASSETS_CONFIRMED_RE =
  /\b(?:(?:i|we)(?:'ll|'d| will| can| would| have| am going to| are going to)?\s+(?:provide|send|supply|share|give you|have)\s+(?:the\s+|our\s+|my\s+)?(?:[a-z]+\s+and\s+)?(?:logo|photos|images|pictures|brand assets?|icons?|videos?|sketches?|tagline)|(?:have|got)\s+(?:our|my)\s+(?:logo|photos|images|tagline))\b/i
const CLIENT_ASSETS_INHERITED_OWNER_RE =
  /\b(?:i|we)(?:'ll|'d| will| can| would| have| am going to| are going to)?\s+(?:provide|send|supply|share|give you|have)\b/i
const CLIENT_ASSETS_MENTION_RE = /\b(?:logo|photos|images|pictures|brand assets?|tagline|sketches?)\b/i

const BUDGET_CONCRETE_PATTERNS: readonly RegExp[] = [
  /([$₹€£]\s?\d+(?:,\d+)*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?)/i,
  /\b(?:rs\.?|inr|usd|eur|gbp)\s?\d+(?:,\d+)*(?:\.\d+)?(?:\s?(?:k|lakh|lakhs))?\b/i,
  /\b\d+(?:,\d+)*(?:\.\d+)?\s?(?:k\s)?(?:dollars|rupees|usd|inr|euros?|pounds?)\b/i,
]
const BUDGET_MENTION_RE = /\b(?:budget|tight|pricing|cost)\b/i

const DEFINITION_OF_DONE_CONCRETE_RE =
  /\b(?:done when|acceptance criteria|definition of done|(?:\d+|one|two|three|four|five)\s+rounds?\s+of\s+(?:changes|feedback|revisions)|(?:revisions?|sign[- ]off|approval)\s+(?:are|is)\s+(?:included|approved))\b/i
const DEFINITION_OF_DONE_MENTION_RE =
  /\b(?:sign[- ]off|approval|revisions?|rounds? of (?:changes|feedback|revisions)|handover)\b/i

const AUDIENCE_RE =
  /\b(?:target audience|our audience|aimed at|designed for|for (?:our )?(?:customers|clients|users|students|patients|parents|kids|businesses|gamers|developers)|roles?\b)\b/i

// Logo-specific
const LOGO_USAGE_RE =
  /\b(?:print|packaging|merch|t-?shirts?|business cards?|social media|signage|app icon)\b/i
const COLORS_RE =
  /\b(?:colou?rs?|palette|monochrome|black and white|pastel|gold|navy|blue|red|green)\b/i
const FILE_FORMATS_RE =
  /\b(?:svg|png|pdf|eps|ai|vector|source files?|transparent|dark and light|file formats?)\b/i

// App-specific
const PLATFORMS_RE =
  /\b(?:ios|android|mobile|web|desktop|cross[- ]platform|iphone|ipad|react native|flutter)\b/i
const CORE_FLOWS_RE =
  /\b(?:screens?|user flows?|onboarding|booking|chat|feed|profile|dashboard|notifications?|checkout|search)\b/i
const INTEGRATIONS_RE =
  /\b(?:api|apis|backend|database|stripe|payments?|push notifications?|analytics|crm|webhooks?|third[- ]party)\b/i

// Video-specific
const FOOTAGE_RE =
  /\b(?:footage|raw clips?|raw video|clips?|recordings?|b-?roll|(?:we|i)\s+(?:shot|recorded|filmed)|google drive|dropbox)\b/i
const DURATION_RE =
  /\b(?:\d+\s*(?:sec(?:onds?)?|mins?|minutes?|hrs?|hours?)|under \d+ (?:minutes?|seconds?)|short[- ]form|long[- ]form|runtime|length)\b/i
const ASPECT_RATIO_RE =
  /\b(?:16:9|9:16|1:1|4:5|vertical|horizontal|portrait|landscape|square|youtube|tiktok|reels?|shorts?)\b/i
const AUDIO_CAPTIONS_RE =
  /\b(?:music|background track|voiceover|voice[- ]over|sfx|sound effects?|subtitles?|captions?|audio)\b/i

// General-specific
const DELIVERABLES_RE = /\b(?:deliverables?|scope|outputs?|files?)\b/i
const GENERAL_PURPOSE_RE = /\b(?:project|help|something)\b/i

export function detectProjectType(
  clauses: readonly Clause[],
  normalizedFull: string
): ProjectTypeId | null {
  if (!/[a-z0-9]/i.test(normalizedFull)) {
    return null
  }

  const scores = new Map<ProjectTypeId, number>()
  for (const pt of PROJECT_TYPES) {
    if (pt.id === 'general') continue
    let total = 0
    const matchedPhrases = new Set<string>()

    for (const clause of clauses) {
      if (clause.polarity === 'refusal') continue
      for (const cue of pt.cues) {
        if (matchedPhrases.has(cue.phrase)) continue
        const re = new RegExp(`\\b${escapeRegExp(cue.phrase)}\\b`, 'i')
        const m = re.exec(clause.normalized)
        if (!m) continue

        if (cue.excludeIfPrecededBy && cue.excludeIfPrecededBy.length > 0) {
          const before = clause.normalized.slice(0, m.index)
          const exclRe = new RegExp(
            `\\b(?:${cue.excludeIfPrecededBy.map(escapeRegExp).join('|')})\\b`,
            'i'
          )
          if (exclRe.test(before)) continue
        }

        matchedPhrases.add(cue.phrase)
        total += cue.weight
      }
    }

    scores.set(pt.id, total)
  }

  let maxScore = 0
  let winners: ProjectTypeId[] = []
  for (const [id, score] of scores.entries()) {
    if (score > maxScore) {
      maxScore = score
      winners = [id]
    } else if (score === maxScore && score > 0) {
      winners.push(id)
    }
  }

  // Ties or weak matches (< 2 points) use general
  if (maxScore < 2 || winners.length !== 1) {
    return 'general'
  }

  return winners[0]
}

export function collectVagueMatches(
  norm: ReturnType<typeof normalizeText>,
  vagueWords: readonly VagueWordEntry[],
  activeChecklistIds?: ReadonlySet<ChecklistId>
): VagueMatch[] {
  if (vagueWords.length === 0 || norm.normalized.length === 0) return []

  const sorted = [...vagueWords].sort((a, b) => b.term.length - a.term.length)
  const byTerm = new Map<string, VagueWordEntry>()
  for (const entry of sorted) {
    const key = entry.term.toLowerCase()
    if (!byTerm.has(key)) byTerm.set(key, entry)
  }

  const pattern = new RegExp(
    `(^|[^a-z0-9])(${sorted.map((e) => escapeRegExp(e.term.toLowerCase())).join('|')})(?=[^a-z0-9]|$)`,
    'g'
  )

  const matches: VagueMatch[] = []
  let match: RegExpExecArray | null
  while ((match = pattern.exec(norm.normalized)) !== null) {
    const prefix = match[1]
    const term = match[2].toLowerCase()
    const entry = byTerm.get(term)
    if (!entry) continue

    const targetId: ChecklistId =
      activeChecklistIds && !activeChecklistIds.has(entry.checklistId)
        ? activeChecklistIds.has('deliverables')
          ? 'deliverables'
          : 'purpose'
        : entry.checklistId

    const termStart = match.index + prefix.length
    const termEnd = termStart + term.length
    const span = toOriginalSpan(norm, termStart, termEnd)
    if (!span) continue

    matches.push({
      entry: { ...entry, checklistId: targetId },
      evidence: {
        quote: norm.original.slice(span.start, span.end),
        start: span.start,
        end: span.end,
      },
    })
    if (match[0].length === 0) pattern.lastIndex++
  }

  return matches
}

function deduplicateEvidence(list: readonly Evidence[]): Evidence[] {
  const seen = new Set<string>()
  const out: Evidence[] = []
  for (const ev of list) {
    const key = `${ev.start}:${ev.end}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(ev)
  }
  return out
}

function consolidateObservations(
  checklist: readonly ChecklistItemDef[],
  observations: readonly Observation[],
  vagueMatches: readonly VagueMatch[],
  projectType: ProjectTypeId | null
): Point[] {
  const obsById = new Map<ChecklistId, Observation[]>()
  for (const obs of observations) {
    const list = obsById.get(obs.checklistId) ?? []
    list.push(obs)
    obsById.set(obs.checklistId, list)
  }

  const vagueById = new Map<ChecklistId, VagueMatch[]>()
  for (const vm of vagueMatches) {
    const list = vagueById.get(vm.entry.checklistId) ?? []
    list.push(vm)
    vagueById.set(vm.entry.checklistId, list)
  }

  return checklist.map((item) => {
    const obsList = obsById.get(item.id) ?? []
    const vms = vagueById.get(item.id) ?? []

    if (obsList.length === 0 && vms.length === 0) {
      return {
        id: `pt-${item.id}`,
        checklistId: item.id,
        label: 'missing',
        text: item.defaultMissingText,
        evidence: [],
        source: 'client_message',
      }
    }

    if (obsList.length === 0 && vms.length > 0) {
      const evidence = deduplicateEvidence(vms.map((v) => v.evidence))
      const terms = Array.from(new Set(vms.map((v) => `"${v.evidence.quote}"`))).join(', ')
      return {
        id: `pt-${item.id}`,
        checklistId: item.id,
        label: 'unclear',
        text: `${item.label} mentioned vaguely (${terms})`,
        evidence,
        source: 'client_message',
      }
    }

    const distinctLabels = new Set(obsList.map((o) => o.label))
    const hasConfirmed = distinctLabels.has('confirmed')
    const hasRefusal = distinctLabels.has('not_requested')
    const hasUnclear = distinctLabels.has('unclear')

    let finalLabel: Label
    if (hasConfirmed && hasRefusal) {
      finalLabel = 'unclear'
    } else if (hasRefusal && hasUnclear) {
      finalLabel = 'unclear'
    } else if (hasConfirmed && vms.length > 0 && (item.id === 'style' || item.id === 'deadline')) {
      finalLabel = 'unclear'
    } else if (hasConfirmed && hasUnclear) {
      finalLabel = item.id === 'style' || item.id === 'deadline' ? 'unclear' : 'confirmed'
    } else if (hasConfirmed) {
      finalLabel = 'confirmed'
    } else if (hasRefusal) {
      finalLabel = 'not_requested'
    } else {
      finalLabel = 'unclear'
    }

    const evidence = deduplicateEvidence([
      ...obsList.map((o) => o.evidence),
      ...vms.map((v) => v.evidence),
    ])

    let text: string
    if (hasConfirmed && hasRefusal) {
      text = `${item.label}: conflicting request and refusal`
    } else if (finalLabel === 'confirmed') {
      const confirmedSummaries = Array.from(
        new Set(obsList.filter((o) => o.label === 'confirmed').map((o) => o.summary))
      )
      if (item.id === 'purpose' && projectType) {
        text =
          projectType === 'website'
            ? 'Website'
            : projectType === 'general'
              ? confirmedSummaries.join(', ')
              : projectType.charAt(0).toUpperCase() + projectType.slice(1)
      } else {
        text = confirmedSummaries.join(', ')
      }
    } else if (finalLabel === 'not_requested') {
      text = `${item.label} explicitly excluded`
    } else {
      const summaries = Array.from(new Set(obsList.map((o) => o.summary)))
      text = summaries.join('; ')
    }

    return {
      id: `pt-${item.id}`,
      checklistId: item.id,
      label: finalLabel,
      text,
      evidence,
      source: 'client_message',
    }
  })
}

function buildQuestions(
  checklist: readonly ChecklistItemDef[],
  points: readonly Point[],
  vagueMatches: readonly VagueMatch[],
  projectType: ProjectTypeId | null
): Question[] {
  const byId = new Map<ChecklistId, Point>()
  for (const pt of points) {
    byId.set(pt.checklistId, pt)
  }

  const defById = new Map<ChecklistId, ChecklistItemDef>()
  for (const def of checklist) {
    defById.set(def.id, def)
  }

  const vagueTermsById = new Map<ChecklistId, string[]>()
  for (const vm of vagueMatches) {
    const arr = vagueTermsById.get(vm.entry.checklistId) ?? []
    if (!arr.includes(vm.evidence.quote)) arr.push(vm.evidence.quote)
    vagueTermsById.set(vm.entry.checklistId, arr)
  }

  const questions: Question[] = []
  const handled = new Set<ChecklistId>()

  // Website-only merge: content + form fields when a form is requested/unclear
  const formPt = byId.get('feature_form')
  const contentPt = byId.get('content')
  const formFieldsPt = byId.get('form_fields')
  const formActive = formPt && (formPt.label === 'confirmed' || formPt.label === 'unclear')

  if (
    formActive &&
    contentPt &&
    formFieldsPt &&
    contentPt.label !== 'confirmed' &&
    formFieldsPt.label !== 'confirmed'
  ) {
    handled.add('content')
    handled.add('form_fields')
    questions.push({
      id: 'q-content_form_fields',
      checklistIds: ['content', 'form_fields'],
      text: 'Who will provide the written content for the site, and which fields should the form have?',
      priority: 'high',
      origin: 'rule',
    })
  } else if (!formActive && defById.has('form_fields')) {
    handled.add('form_fields')
  }

  const orderedDefs = [...checklist].sort((a, b) => a.priorityRank - b.priorityRank)

  for (const def of orderedDefs) {
    if (handled.has(def.id)) continue
    const pt = byId.get(def.id)
    if (!pt) continue

    const vagueTerms = vagueTermsById.get(def.id) ?? []

    if (pt.label === 'confirmed' || pt.label === 'not_requested') {
      if (vagueTerms.length > 0 && vagueMatches.some((v) => v.entry.checklistId === def.id)) {
        const vm = vagueMatches.find((v) => v.entry.checklistId === def.id)!
        questions.push({
          id: `q-${def.id}`,
          checklistIds: [def.id],
          text: vm.entry.question,
          priority: 'low',
          origin: 'rule',
        })
      }
      continue
    }

    handled.add(def.id)

    let text = def.defaultQuestion
    let priority: Priority = def.priority

    if (def.id === 'deadline' && vagueTerms.length > 0) {
      text = `You mentioned "${vagueTerms[0]}" — what is your exact target delivery date, and is it fixed?`
      priority = 'high'
    } else if (def.id === 'style' && vagueTerms.length > 0) {
      if (projectType === 'video') {
        text = `What does "${vagueTerms[0]}" mean for this video? Please share 1–2 reference videos showing the pacing and look you want.`
      } else if (projectType === 'logo') {
        text = `What does "${vagueTerms[0]}" look like to you? Please share 2–3 logos whose style matches what you want.`
      } else {
        text = `What does "${vagueTerms[0]}" look like to you? Please share two or three example sites.`
      }
      priority = def.priority
    } else if (def.group === 'feature' && pt.label === 'unclear') {
      text = `Is "${def.label}" required for launch, optional, or out of scope?`
      priority = 'medium'
    }

    questions.push({
      id: `q-${def.id}`,
      checklistIds: [def.id],
      text,
      priority,
      origin: 'rule',
    })
  }

  const priorityOrder: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
  return questions.sort((a, b) => {
    const pDiff = priorityOrder[a.priority] - priorityOrder[b.priority]
    if (pDiff !== 0) return pDiff
    const rankA = defById.get(a.checklistIds[0])?.priorityRank ?? 999
    const rankB = defById.get(b.checklistIds[0])?.priorityRank ?? 999
    return rankA - rankB
  })
}

function buildBrief(checklist: readonly ChecklistItemDef[], points: readonly Point[]): BriefField[] {
  const byId = new Map<ChecklistId, Point>()
  for (const pt of points) {
    byId.set(pt.checklistId, pt)
  }

  const fields: BriefField[] = []
  const notIncluded: string[] = []

  for (const def of checklist) {
    const pt = byId.get(def.id)
    if (!pt) continue

    if (pt.label === 'not_requested') {
      notIncluded.push(def.label)
      continue
    }

    fields.push({
      key: def.id,
      label: def.label,
      value: pt.label === 'confirmed' ? pt.text : TBC,
      status: pt.label,
    })
  }

  if (notIncluded.length > 0) {
    fields.push({
      key: 'not_included',
      label: 'Not included',
      value: notIncluded.join(', '),
      status: 'not_requested',
    })
  }

  return fields
}

export function analyse(message: string, options: AnalyzeOptions = {}): Analysis {
  const shortForms = options.shortForms ?? SHORT_FORMS
  const vagueWords = options.vagueWords ?? VAGUE_WORDS

  const norm = normalizeText(message, shortForms)
  const clauses = splitClauses(norm)

  const detectedType = options.projectType ?? detectProjectType(clauses, norm.normalized)
  const checklist =
    options.checklist ??
    (detectedType ? CHECKLISTS_BY_TYPE[detectedType] : WEBSITE_CHECKLIST)
  const activeIds = new Set<ChecklistId>(checklist.map((item) => item.id))
  const vagueMatches = collectVagueMatches(norm, vagueWords, activeIds)

  const observations: Observation[] = []
  const sentenceHasAssetProvider = new Set<number>()
  for (const clause of clauses) {
    if (clause.polarity === 'request' && CLIENT_ASSETS_INHERITED_OWNER_RE.test(clause.normalized)) {
      sentenceHasAssetProvider.add(clause.sentenceIndex)
    }
  }

  for (const clause of clauses) {
    const ev: Evidence = {
      quote: clause.text,
      start: clause.origStart,
      end: clause.origEnd,
    }
    const label = polarityToLabel(clause.polarity)
    const cNorm = clause.normalized

    // Purpose
    if (activeIds.has('purpose')) {
      const typeHit = PROJECT_TYPE_RE.exec(cNorm)
      const hasStandaloneSite =
        STANDALONE_SITE_RE.test(cNorm) && !EXCLUDED_SITE_CONTEXT_RE.test(cNorm)
      const isAssetSupplyingLogo =
        typeHit?.[1].toLowerCase() === 'logo' && CLIENT_ASSETS_INHERITED_OWNER_RE.test(cNorm)
      const hasGeneralPurpose =
        detectedType === 'general' && GENERAL_PURPOSE_RE.test(cNorm)

      if ((typeHit && !isAssetSupplyingLogo) || hasStandaloneSite || hasGeneralPurpose) {
        observations.push({
          checklistId: 'purpose',
          label,
          summary: clause.text,
          evidence: ev,
        })
      }
    }

    // Pages (website)
    if (activeIds.has('pages')) {
      const countHit = PAGE_COUNT_RE.exec(cNorm)
      const namedPages: string[] = []
      NAMED_PAGE_RE.lastIndex = 0
      let namedMatch: RegExpExecArray | null
      while ((namedMatch = NAMED_PAGE_RE.exec(cNorm)) !== null) {
        const pageLabel = `${namedMatch[1].replace('homepage', 'home')} page`
        if (!namedPages.includes(pageLabel)) namedPages.push(pageLabel)
      }

      if (countHit || namedPages.length > 0) {
        const summaryParts: string[] = []
        if (countHit) {
          const rawCount = countHit[1]
          const singular = rawCount === '1' || rawCount.toLowerCase() === 'one'
          summaryParts.push(`${rawCount} ${singular ? 'page' : 'pages'}`)
        }
        if (namedPages.length > 0) summaryParts.push(namedPages.join(', '))
        observations.push({
          checklistId: 'pages',
          label,
          summary: summaryParts.join(' — '),
          evidence: ev,
        })
      } else if (VAGUE_PAGES_RE.test(cNorm)) {
        observations.push({
          checklistId: 'pages',
          label: clause.polarity === 'refusal' ? 'not_requested' : 'unclear',
          summary: 'Pages mentioned without count or list',
          evidence: ev,
        })
      }
    }

    // Features
    for (const feat of FEATURE_PATTERNS) {
      if (activeIds.has(feat.id) && feat.re.test(cNorm)) {
        observations.push({
          checklistId: feat.id,
          label,
          summary: feat.label,
          evidence: ev,
        })
      }
    }

    // Form fields
    if (activeIds.has('form_fields') && FORM_FIELDS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'form_fields',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }

    // Content
    if (activeIds.has('content')) {
      if (CONTENT_CONFIRMED_RE.test(cNorm)) {
        observations.push({
          checklistId: 'content',
          label,
          summary: clause.text,
          evidence: ev,
        })
      } else if (CONTENT_MENTION_RE.test(cNorm)) {
        observations.push({
          checklistId: 'content',
          label: clause.polarity === 'refusal' ? 'not_requested' : 'unclear',
          summary: 'Content mentioned without clear ownership',
          evidence: ev,
        })
      }
    }

    // Style
    if (activeIds.has('style')) {
      const styleSpecHit = STYLE_CONCRETE_RE.exec(cNorm)
      if (styleSpecHit) {
        observations.push({
          checklistId: 'style',
          label,
          summary: styleSpecHit[0],
          evidence: ev,
        })
      } else if (STYLE_MENTION_RE.test(cNorm)) {
        observations.push({
          checklistId: 'style',
          label: clause.polarity === 'refusal' ? 'not_requested' : 'unclear',
          summary: 'Style mentioned without concrete references',
          evidence: ev,
        })
      }
    }

    // Deadline
    if (activeIds.has('deadline')) {
      const concreteDate = DEADLINE_CONCRETE_PATTERNS.map((re) => re.exec(cNorm)).find(Boolean)
      if (concreteDate) {
        observations.push({
          checklistId: 'deadline',
          label:
            clause.polarity === 'refusal'
              ? 'not_requested'
              : clause.polarity === 'doubt'
                ? 'unclear'
                : 'confirmed',
          summary: concreteDate[0],
          evidence: ev,
        })
      }
    }

    // Client-provided assets
    if (activeIds.has('client_assets')) {
      const skipOwnLogoProjectCue =
        detectedType === 'logo' && !CLIENT_ASSETS_INHERITED_OWNER_RE.test(cNorm)
      if (
        CLIENT_ASSETS_CONFIRMED_RE.test(cNorm) ||
        (clause.inherited &&
          clause.polarity === 'request' &&
          sentenceHasAssetProvider.has(clause.sentenceIndex) &&
          CLIENT_ASSETS_MENTION_RE.test(cNorm))
      ) {
        observations.push({
          checklistId: 'client_assets',
          label: 'confirmed',
          summary: clause.text,
          evidence: ev,
        })
      } else if (!skipOwnLogoProjectCue && CLIENT_ASSETS_MENTION_RE.test(cNorm)) {
        observations.push({
          checklistId: 'client_assets',
          label: clause.polarity === 'refusal' ? 'not_requested' : 'unclear',
          summary: 'Assets mentioned without saying who supplies them',
          evidence: ev,
        })
      }
    }

    // Budget
    if (activeIds.has('budget')) {
      const concreteBudget = BUDGET_CONCRETE_PATTERNS.map((re) => re.exec(cNorm)).find(Boolean)
      if (concreteBudget) {
        observations.push({
          checklistId: 'budget',
          label:
            clause.polarity === 'refusal'
              ? 'not_requested'
              : clause.polarity === 'doubt'
                ? 'unclear'
                : 'confirmed',
          summary: concreteBudget[0],
          evidence: ev,
        })
      } else if (BUDGET_MENTION_RE.test(cNorm)) {
        observations.push({
          checklistId: 'budget',
          label: clause.polarity === 'refusal' ? 'not_requested' : 'unclear',
          summary: 'Budget mentioned without an amount',
          evidence: ev,
        })
      }
    }

    // Definition of done
    if (activeIds.has('definition_of_done')) {
      const doneConcrete = DEFINITION_OF_DONE_CONCRETE_RE.exec(cNorm)
      if (doneConcrete) {
        observations.push({
          checklistId: 'definition_of_done',
          label:
            clause.polarity === 'refusal'
              ? 'not_requested'
              : clause.polarity === 'doubt'
                ? 'unclear'
                : 'confirmed',
          summary: clause.text,
          evidence: ev,
        })
      } else if (DEFINITION_OF_DONE_MENTION_RE.test(cNorm)) {
        observations.push({
          checklistId: 'definition_of_done',
          label,
          summary: clause.text,
          evidence: ev,
        })
      }
    }

    // Audience (logo, app, general)
    if (activeIds.has('audience') && AUDIENCE_RE.test(cNorm)) {
      observations.push({
        checklistId: 'audience',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }

    // Logo-specific rules
    if (activeIds.has('logo_usage') && LOGO_USAGE_RE.test(cNorm)) {
      observations.push({
        checklistId: 'logo_usage',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }
    if (activeIds.has('colors') && COLORS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'colors',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }
    if (activeIds.has('file_formats') && FILE_FORMATS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'file_formats',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }

    // App-specific rules
    if (activeIds.has('platforms') && PLATFORMS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'platforms',
        label,
        summary: PLATFORMS_RE.exec(cNorm)![0],
        evidence: ev,
      })
    }
    if (activeIds.has('core_flows') && CORE_FLOWS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'core_flows',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }
    if (activeIds.has('integrations') && INTEGRATIONS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'integrations',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }

    // Video-specific rules
    if (activeIds.has('footage') && FOOTAGE_RE.test(cNorm)) {
      observations.push({
        checklistId: 'footage',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }
    if (activeIds.has('duration') && DURATION_RE.test(cNorm)) {
      observations.push({
        checklistId: 'duration',
        label,
        summary: DURATION_RE.exec(cNorm)![0],
        evidence: ev,
      })
    }
    if (activeIds.has('aspect_ratio') && ASPECT_RATIO_RE.test(cNorm)) {
      observations.push({
        checklistId: 'aspect_ratio',
        label,
        summary: ASPECT_RATIO_RE.exec(cNorm)![0],
        evidence: ev,
      })
    }
    if (activeIds.has('audio_captions') && AUDIO_CAPTIONS_RE.test(cNorm)) {
      observations.push({
        checklistId: 'audio_captions',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }

    // General deliverables
    if (activeIds.has('deliverables') && DELIVERABLES_RE.test(cNorm)) {
      observations.push({
        checklistId: 'deliverables',
        label,
        summary: clause.text,
        evidence: ev,
      })
    }
  }

  const rawPoints = consolidateObservations(checklist, observations, vagueMatches, detectedType)
  const points = runQuoteCheck(message, rawPoints)
  const questions = buildQuestions(checklist, points, vagueMatches, detectedType)
  const brief = buildBrief(checklist, points)

  return {
    projectType: detectedType,
    points,
    questions,
    brief,
  }
}

export const analyze = analyse
