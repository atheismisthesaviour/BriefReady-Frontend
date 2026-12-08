export type Status = 'confirmed' | 'unclear' | 'missing' | 'excluded'
export type Polarity = 'request' | 'refusal' | 'doubt' | 'neutral'

export interface SentencePart {
  id: string
  text: string
  start: number
  end: number
  polarity: Polarity
  signal?: string
  inherited: boolean
}

export interface QuoteCheck {
  checked: number
  passed: number
  downgraded: string[]
}
export type Priority = 'high' | 'medium' | 'low'

export interface Citation {
  phrase: string
  start: number
  end: number
}

export interface ReviewItem {
  id: string
  category: string
  status: Status
  value?: string
  quote?: string
  citation?: Citation
  note: string
}

export interface VagueTerm {
  term: string
  quote: string
  citation: Citation
  ask: string
  expanded?: string
}

export interface BriefField {
  key: string
  label: string
  value: string
  confirmed: boolean
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
  tbc: boolean
}

export interface Question {
  id: string
  text: string
  priority: Priority
  reason: string
}

export interface Analysis {
  items: ReviewItem[]
  vague: VagueTerm[]
  brief: BriefField[]
  checklist: ChecklistItem[]
  questions: Question[]
  parts: SentencePart[]
  quoteCheck: QuoteCheck
}

export const TBC = 'To be confirmed'

const SHORT_FORMS: Record<string, string> = {
  asap: 'as soon as possible',
  etc: 'et cetera (and other things)',
  seo: 'search engine optimisation',
  cms: 'content management system',
  ui: 'user interface',
  ux: 'user experience',
  eod: 'end of day',
  eow: 'end of week',
  mvp: 'minimum viable product',
  tbd: 'to be decided',
}

const REFUSAL_RE = /\b(don['’]?t|do not|does not|doesn['’]?t|won['’]?t|no need|not (?:need|want|required|necessary|interested)|without|skip|exclude|no)\b/i
const DOUBT_RE = /\b(maybe|might|possibly|perhaps|if possible|nice to have|not sure|optional|probably|later|someday|eventually)\b/i
const REQUEST_RE = /\b(need|needs|want|wants|must|should|require[sd]?|include|build|make|add|will|have to|has to)\b/i

/** Splits text into sentence parts at sentence ends, commas and the joiners "but", "and", "or". */
export function splitParts(text: string): SentencePart[] {
  const parts: SentencePart[] = []
  const sentenceRe = /[^.!?\n;]+/g
  let s: RegExpExecArray | null
  let n = 0
  while ((s = sentenceRe.exec(text))) {
    const sentence = s[0]
    const base = s.index
    const pieces: { start: number; end: number }[] = []
    const splitRe = /,|\s(?=(?:but|and|or)\b)/gi
    let last = 0
    let m: RegExpExecArray | null
    while ((m = splitRe.exec(sentence))) {
      pieces.push({ start: last, end: m.index })
      last = m.index + m[0].length
    }
    pieces.push({ start: last, end: sentence.length })

    let carried: Polarity = 'neutral'
    for (const p of pieces) {
      let start = p.start
      let end = p.end
      while (start < end && /\s/.test(sentence[start])) start++
      while (end > start && /\s/.test(sentence[end - 1])) end--
      if (end - start < 2) continue
      const partText = sentence.slice(start, end)
      if (/^but\b/i.test(partText)) carried = 'neutral'

      const doubt = DOUBT_RE.exec(partText)
      const refusal = REFUSAL_RE.exec(partText)
      const request = REQUEST_RE.exec(partText)
      let polarity: Polarity
      let signal: string | undefined
      let inherited = false
      if (doubt) {
        polarity = 'doubt'
        signal = doubt[0]
      } else if (refusal) {
        polarity = 'refusal'
        signal = refusal[0]
      } else if (request) {
        polarity = 'request'
        signal = request[0]
      } else if (carried === 'refusal') {
        polarity = 'refusal'
        inherited = true
      } else {
        polarity = 'neutral'
      }
      if (!inherited) carried = polarity
      parts.push({ id: `p${n++}`, text: partText, start: base + start, end: base + end, polarity, signal, inherited })
    }
  }
  return parts
}

function partAt(parts: SentencePart[], index: number) {
  return parts.find((p) => index >= p.start && index < p.end)
}

/** Every Confirmed point must exist word for word in the original message, or it is downgraded. */
function runQuoteCheck(text: string, items: ReviewItem[]): QuoteCheck {
  let checked = 0
  let passed = 0
  const downgraded: string[] = []
  for (const i of items) {
    if (i.status !== 'confirmed') continue
    checked++
    const ok = !!i.citation && text.slice(i.citation.start, i.citation.end) === i.citation.phrase && i.citation.phrase.trim().length > 0
    if (ok) {
      passed++
    } else {
      i.status = 'unclear'
      i.note = 'Could not verify the exact words in the original message, so this is not Confirmed.'
      downgraded.push(i.category)
    }
  }
  return { checked, passed, downgraded }
}

const VAGUE: Record<string, string> = {
  modern: 'Ask for two or three reference sites they consider "modern".',
  sleek: 'Ask for reference sites or brand guidelines.',
  clean: 'Ask what "clean" looks like to them, with examples.',
  beautiful: 'Ask for visual references or existing brand assets.',
  professional: 'Ask which competitors or brands set the tone.',
  simple: 'Ask what must be included and what can be left out.',
  basic: 'Ask which features count as "basic".',
  minimal: 'Ask what the minimum acceptable scope is.',
  'user-friendly': 'Ask who the users are and what they must be able to do.',
  intuitive: 'Ask which tasks users must complete without help.',
  quickly: 'Ask for a specific date or number of days.',
  quick: 'Ask for a specific date or number of days.',
  fast: 'Clarify: fast delivery (date) or fast loading (performance target)?',
  asap: 'Ask for a calendar date and whether it is fixed.',
  'as soon as possible': 'Ask for a calendar date and whether it is fixed.',
  soon: 'Ask for a calendar date.',
  urgent: 'Ask what date makes it urgent and why.',
  cheap: 'Ask for a budget range.',
  affordable: 'Ask for a budget range.',
  some: 'Ask for an exact number or list.',
  few: 'Ask for an exact number or list.',
  'a couple': 'Ask for an exact number or list.',
  etc: 'Ask them to list everything "etc." covers.',
  'and so on': 'Ask them to list everything it covers.',
  nice: 'Ask what specifically would make it "nice".',
  cool: 'Ask for references.',
  scalable: 'Ask about expected traffic or growth.',
  'good seo': 'Ask which keywords or ranking goals matter.',
  'state of the art': 'Ask for reference products.',
  'like apple': 'Confirm which aspects of the reference to follow.',
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
}

function clauseBounds(text: string, index: number) {
  const breakers = /[.!?\n;]/
  let start = index
  while (start > 0 && !breakers.test(text[start - 1])) start--
  let end = index
  while (end < text.length && !breakers.test(text[end])) end++
  while (start < end && /\s/.test(text[start])) start++
  return { start, end }
}

function quoteAt(text: string, index: number) {
  const { start, end } = clauseBounds(text, index)
  let q = text.slice(start, end).trim()
  if (q.length > 160) q = q.slice(0, 157).trimEnd() + '…'
  return q
}

function hasHedge(clause: string) {
  return /\b(maybe|might|possibly|perhaps|if possible|nice to have|not sure|could|optional|probably|later)\b/i.test(clause)
}

function findVagueIn(clause: string) {
  const lower = clause.toLowerCase()
  return Object.keys(VAGUE).find((t) => new RegExp(`(^|[^a-z])${escapeRe(t)}([^a-z]|$)`).test(lower))
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function firstMatch(text: string, patterns: RegExp[]) {
  for (const p of patterns) {
    const re = new RegExp(p.source, p.flags.includes('i') ? p.flags.replace('g', '') : p.flags.replace('g', '') + 'i')
    const m = re.exec(text)
    if (m) return { phrase: m[0], start: m.index, end: m.index + m[0].length }
  }
  return null
}

function allMatches(text: string, re: RegExp) {
  const out: { m: RegExpExecArray }[] = []
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
  let m: RegExpExecArray | null
  while ((m = g.exec(text))) {
    out.push({ m })
    if (m[0].length === 0) g.lastIndex++
  }
  return out
}

function cite(text: string, hit: { phrase: string; start: number; end: number }): Pick<ReviewItem, 'quote' | 'citation'> {
  return { quote: quoteAt(text, hit.start), citation: hit }
}

const FEATURES: { name: string; re: RegExp }[] = [
  { name: 'Contact form', re: /\b(contact|enquiry|inquiry|lead)\s+forms?\b/i },
  { name: 'Form', re: /\b(a|an|the|one)\s+forms?\b/i },
  { name: 'Contact details', re: /\b(contact details|contact info(rmation)?|phone number|email address|our address|my address)\b/i },
  { name: 'User accounts / login', re: /\b(log ?in|sign ?up|sign ?in|user accounts?|registration|authentication)\b/i },
  { name: 'Online payments', re: /\b(payments?|checkout|stripe|razorpay|paypal|accept cards?)\b/i },
  { name: 'Booking / appointments', re: /\b(booking|appointments?|reservations?|schedul(e|ing) (calls?|meetings?))\b/i },
  { name: 'Blog', re: /\bblog\b/i },
  { name: 'Search', re: /\bsearch (bar|function|feature)?\b/i },
  { name: 'Newsletter signup', re: /\b(newsletter|mailing list|email signup)\b/i },
  { name: 'Image gallery', re: /\b(gallery|portfolio grid|photo showcase)\b/i },
  { name: 'Content editing (CMS)', re: /\b(cms|edit (the )?content|update (the )?content (ourselves|myself)|admin panel)\b/i },
  { name: 'Dashboard', re: /\bdashboard\b/i },
  { name: 'Live chat', re: /\b(live chat|chat ?bot|whatsapp (button|chat))\b/i },
  { name: 'Map / location', re: /\b(google maps?|map|directions)\b/i },
  { name: 'Multi-language', re: /\b(multi-?lingual|multiple languages|translation|hindi and english)\b/i },
  { name: 'Product catalogue / store', re: /\b(e-?commerce|online store|product (catalog|catalogue|listings?)|shop)\b/i },
  { name: 'Testimonials / reviews', re: /\b(testimonials?|reviews section)\b/i },
  { name: 'Analytics', re: /\b(analytics|tracking|google analytics)\b/i },
]

const PAGE_NAMES = '(home|homepage|about(?: us)?|contact(?: us)?|services?|pricing|blog|portfolio|gallery|faq|shop|team|careers|menu|products?|landing|checkout|privacy|terms)'

export function analyze(raw: string): Analysis {
  const text = raw.replace(/\r\n/g, '\n')
  const items: ReviewItem[] = []
  const parts = splitParts(text)
  let n = 0
  const id = () => `i${n++}`

  // Project type
  const typeHit = firstMatch(text, [
    /\b(landing page|e-?commerce (site|store|website)|online store|web ?app|mobile app|portfolio (site|website)|website|web site|site|app)\b/i,
  ])
  items.push(
    typeHit
      ? { id: id(), category: 'Project type', status: 'confirmed', value: capitalize(typeHit.phrase), note: 'Stated in the request.', ...cite(text, typeHit) }
      : { id: id(), category: 'Project type', status: 'missing', note: 'The request does not say what is being built.' },
  )

  // Pages
  const countHit = firstMatch(text, [/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]*pages?\b/i])
  const namedPages = new Map<string, { phrase: string; start: number; end: number }>()
  for (const { m } of allMatches(text, new RegExp(`\\b${PAGE_NAMES}\\s+(page|section)s?\\b`, 'gi'))) {
    const name = capitalize(m[1].toLowerCase().replace('homepage', 'home'))
    if (!namedPages.has(name)) namedPages.set(name, { phrase: m[0], start: m.index, end: m.index + m[0].length })
  }
  const vaguePages = firstMatch(text, [/\b(a few|some|several|a couple of|multiple|many)\s+pages\b/i])
  if (countHit) {
    const word = countHit.phrase.toLowerCase().match(/\d+|[a-z]+/)![0]
    const count = Number(word) || NUMBER_WORDS[word]
    items.push({ id: id(), category: 'Page count', status: 'confirmed', value: `${count} page${count === 1 ? '' : 's'}`, note: 'Number of pages stated.', ...cite(text, countHit) })
  } else if (vaguePages) {
    items.push({ id: id(), category: 'Page count', status: 'unclear', note: 'Pages are mentioned but not counted.', ...cite(text, vaguePages) })
  } else if (namedPages.size === 0) {
    items.push({ id: id(), category: 'Page count', status: 'missing', note: 'No pages or sections are listed.' })
  }
  for (const [name, hit] of namedPages) {
    items.push({ id: id(), category: 'Page', status: 'confirmed', value: `${name} page`, note: 'Page named in the request.', ...cite(text, hit) })
  }

  // Features
  let featureFound = false
  const featureNames = new Set<string>()
  for (const f of FEATURES) {
    const hit = firstMatch(text, [f.re])
    if (!hit) continue
    if (f.name === 'Blog' && namedPages.has('Blog')) continue
    if (f.name === 'Form' && featureNames.has('Contact form')) continue
    featureNames.add(f.name)
    const part = partAt(parts, hit.start)
    const polarity = part?.polarity ?? 'neutral'
    const quote = part?.text ?? quoteAt(text, hit.start)
    if (polarity === 'refusal') {
      items.push({
        id: id(),
        category: 'Feature',
        status: 'excluded',
        value: f.name,
        note: part?.inherited
          ? 'The refusal earlier in this list carries over to this item.'
          : `"${part?.signal}" is a refusal — the client does not want this.`,
        quote,
        citation: hit,
      })
      continue
    }
    featureFound = true
    const doubt = polarity === 'doubt'
    items.push({
      id: id(),
      category: 'Feature',
      status: doubt ? 'unclear' : 'confirmed',
      value: f.name,
      note: doubt
        ? `"${part?.signal}" is a doubt word — it may be optional or for later.`
        : part?.signal
          ? `"${part.signal}" is a clear request.`
          : 'Feature stated in the request.',
      quote,
      citation: hit,
    })
  }
  if (!featureFound) {
    items.push({ id: id(), category: 'Feature', status: 'missing', note: 'No specific functionality is described.' })
  }

  // Deadline
  const months = '(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t(ember)?)?|oct(ober)?|nov(ember)?|dec(ember)?)'
  const dateHit = firstMatch(text, [
    new RegExp(`\\b\\d{1,2}(st|nd|rd|th)?\\s+${months}\\b(\\s+\\d{4})?`, 'i'),
    new RegExp(`\\b${months}\\s+\\d{1,2}(st|nd|rd|th)?\\b(,?\\s+\\d{4})?`, 'i'),
    /\b\d{4}-\d{2}-\d{2}\b/,
    /\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/,
    /\b(by|before|on|until)\s+(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|end of (the )?(week|month|year))\b/i,
    /\b(in|within)\s+(\d+|one|two|three|four|five|six|a)\s+(days?|weeks?|months?)\b/i,
  ])
  const vagueDeadline = firstMatch(text, [/\b(asap|as soon as possible|quickly|quick|soon|urgent(ly)?|fast|right away|immediately)\b/i])
  if (dateHit) {
    items.push({ id: id(), category: 'Deadline', status: 'confirmed', value: dateHit.phrase, note: 'Specific timing stated.', ...cite(text, dateHit) })
  } else if (vagueDeadline) {
    items.push({ id: id(), category: 'Deadline', status: 'unclear', note: `"${vagueDeadline.phrase}" is not a date.`, ...cite(text, vagueDeadline) })
  } else {
    items.push({ id: id(), category: 'Deadline', status: 'missing', note: 'No delivery date is given.' })
  }

  // Budget
  const budgetHit = firstMatch(text, [
    /(\$|₹|€|£|\brs\.?\s?|\binr\s?|\busd\s?)\s?\d[\d,]*(\.\d+)?\s?(k|lakh|lakhs)?\b/i,
    /\b\d[\d,]*\s?(k\s)?(dollars|rupees|usd|inr|euros?)\b/i,
  ])
  const vagueBudget = firstMatch(text, [/\b(budget|cheap|affordable|low cost|tight)\b/i])
  if (budgetHit) {
    items.push({ id: id(), category: 'Budget', status: 'confirmed', value: budgetHit.phrase.trim(), note: 'Amount stated.', ...cite(text, budgetHit) })
  } else if (vagueBudget) {
    items.push({ id: id(), category: 'Budget', status: 'unclear', note: 'Budget is referenced without an amount.', ...cite(text, vagueBudget) })
  } else {
    items.push({ id: id(), category: 'Budget', status: 'missing', note: 'No budget is mentioned.' })
  }

  // Content ownership
  const contentOwner = firstMatch(text, [
    /\b(we|i)('ll|'d| will| can| would| are going to)?\s+(provide|send|supply|write|share|give you)\b[^.\n;]*/i,
    /\byou('ll| will| should| can)?\s+(write|create|source|provide)\s+(the\s+)?(copy|content|text|images|photos)\b/i,
  ])
  const contentMention = firstMatch(text, [/\b(content|copy|text|images|photos|logo|pictures)\b/i])
  if (contentOwner) {
    items.push({ id: id(), category: 'Content responsibility', status: 'confirmed', value: contentOwner.phrase.trim(), note: 'Who provides content is stated.', ...cite(text, contentOwner) })
  } else if (contentMention) {
    items.push({ id: id(), category: 'Content responsibility', status: 'unclear', note: 'Content is mentioned but not who supplies it.', ...cite(text, contentMention) })
  } else {
    items.push({ id: id(), category: 'Content responsibility', status: 'missing', note: 'Nobody is assigned to write copy or supply images.' })
  }

  // Platform
  const platformHit = firstMatch(text, [/\b(wordpress|shopify|webflow|wix|squarespace|framer|react|next\.?js|vue|angular|html\/css|plain html|laravel|django)\b/i])
  items.push(
    platformHit
      ? { id: id(), category: 'Platform / tech', status: 'confirmed', value: platformHit.phrase, note: 'Platform named.', ...cite(text, platformHit) }
      : { id: id(), category: 'Platform / tech', status: 'missing', note: 'No platform or tech constraint given.' },
  )

  // Audience
  const audienceHit = firstMatch(text, [
    /\b(target audience|our audience|aimed at|designed for)\b[^.\n;]*/i,
    /\bfor\s+(our\s+)?(customers|clients|students|parents|patients|small businesses|local businesses|investors|developers|recruiters|tourists)\b/i,
  ])
  items.push(
    audienceHit
      ? { id: id(), category: 'Audience', status: 'confirmed', value: audienceHit.phrase.trim(), note: 'Intended users stated.', ...cite(text, audienceHit) }
      : { id: id(), category: 'Audience', status: 'missing', note: 'Who the site is for is not stated.' },
  )

  // Design direction
  const designHit = firstMatch(text, [/\b(brand guidelines?|figma|mockups?|wireframes?|design files?|style guide|brand colou?rs?|our logo)\b/i])
  const styleHit = firstMatch(text, [/\b(modern|sleek|clean|beautiful|professional|minimal|cool|nice|elegant|stylish)\b/i])
  if (designHit) {
    items.push({ id: id(), category: 'Design direction', status: 'confirmed', value: designHit.phrase, note: 'Design references exist.', ...cite(text, designHit) })
  } else if (styleHit) {
    items.push({ id: id(), category: 'Design direction', status: 'unclear', note: `"${styleHit.phrase}" is a preference, not a spec.`, ...cite(text, styleHit) })
  } else {
    items.push({ id: id(), category: 'Design direction', status: 'missing', note: 'No visual direction or references.' })
  }

  // Devices
  const deviceHit = firstMatch(text, [/\b(mobile[- ]friendly|responsive|works on (phones?|mobile)|mobile|ios|android|tablet)\b/i])
  items.push(
    deviceHit
      ? { id: id(), category: 'Devices', status: 'confirmed', value: deviceHit.phrase, note: 'Device support mentioned.', ...cite(text, deviceHit) }
      : { id: id(), category: 'Devices', status: 'missing', note: 'Device support (mobile, desktop) not stated.' },
  )

  // Hosting & domain
  const hostingHit = firstMatch(text, [/\b(hosting|domain|deploy(ed|ment)?|go live|launch|server)\b/i])
  items.push(
    hostingHit
      ? { id: id(), category: 'Hosting & launch', status: partAt(parts, hostingHit.start)?.polarity === 'doubt' ? 'unclear' : 'confirmed', value: hostingHit.phrase, note: 'Launch or hosting is mentioned.', ...cite(text, hostingHit) }
      : { id: id(), category: 'Hosting & launch', status: 'missing', note: 'Who handles hosting and domain is not stated.' },
  )

  // Definition of done
  const doneHit = firstMatch(text, [/\b(done when|acceptance criteria|sign[- ]off|approval|revisions?|rounds? of (changes|feedback)|handover|definition of done)\b[^.\n;]*/i])
  items.push(
    doneHit
      ? { id: id(), category: 'Definition of done', status: 'confirmed', value: doneHit.phrase.trim(), note: 'Completion terms stated.', ...cite(text, doneHit) }
      : { id: id(), category: 'Definition of done', status: 'missing', note: 'Nothing says when the work counts as finished.' },
  )

  // Vague terms
  const vague: VagueTerm[] = []
  const seen = new Set<string>()
  const vagueRe = new RegExp(`(^|[^a-z])(${Object.keys(VAGUE).sort((a, b) => b.length - a.length).map(escapeRe).join('|')})(?=[^a-z]|$)`, 'gi')
  for (const { m } of allMatches(text, vagueRe)) {
    const term = m[2].toLowerCase()
    if (seen.has(term)) continue
    seen.add(term)
    const start = m.index + m[1].length
    vague.push({
      term: m[2],
      quote: quoteAt(text, start),
      citation: { phrase: m[2], start, end: start + m[2].length },
      ask: VAGUE[term],
      expanded: SHORT_FORMS[term],
    })
  }

  const quoteCheck = runQuoteCheck(text, items)

  return {
    items,
    vague,
    parts,
    quoteCheck,
    brief: buildBrief(items),
    checklist: buildChecklist(items),
    questions: buildQuestions(items, vague),
  }
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function confirmedValues(items: ReviewItem[], ...cats: string[]) {
  return items.filter((i) => cats.includes(i.category) && i.status === 'confirmed' && i.value).map((i) => i.value!)
}

function buildBrief(items: ReviewItem[]): BriefField[] {
  const field = (key: string, label: string, values: string[]): BriefField => ({
    key,
    label,
    value: values.length ? values.join(', ') : TBC,
    confirmed: values.length > 0,
  })
  const excluded = items.filter((i) => i.status === 'excluded' && i.value).map((i) => i.value!)
  return [
    field('type', 'Project type', confirmedValues(items, 'Project type')),
    field('audience', 'Audience', confirmedValues(items, 'Audience')),
    field('pages', 'Pages', confirmedValues(items, 'Page count', 'Page')),
    field('features', 'Features', confirmedValues(items, 'Feature')),
    field('content', 'Content responsibility', confirmedValues(items, 'Content responsibility')),
    field('design', 'Design direction', confirmedValues(items, 'Design direction')),
    field('platform', 'Platform / tech', confirmedValues(items, 'Platform / tech')),
    field('devices', 'Devices', confirmedValues(items, 'Devices')),
    field('deadline', 'Deadline', confirmedValues(items, 'Deadline')),
    field('budget', 'Budget', confirmedValues(items, 'Budget')),
    field('hosting', 'Hosting & launch', confirmedValues(items, 'Hosting & launch')),
    field('done', 'Definition of done', confirmedValues(items, 'Definition of done')),
    ...(excluded.length ? [{ key: 'excluded', label: 'Not requested', value: excluded.join(', '), confirmed: true }] : []),
  ]
}

function buildChecklist(items: ReviewItem[]): ChecklistItem[] {
  const list: ChecklistItem[] = []
  let n = 0
  const add = (text: string, tbc = false) => list.push({ id: `c${n++}`, text, done: false, tbc })
  for (const i of items) {
    if (i.status !== 'confirmed' || !i.value) continue
    if (i.category === 'Page') add(`Build ${i.value}`)
    if (i.category === 'Feature') add(`Implement ${i.value.toLowerCase()}`)
    if (i.category === 'Devices') add(`Support ${i.value}`)
  }
  for (const i of items) {
    if (i.status === 'excluded' && i.value) add(`Out of scope: do not build ${i.value.toLowerCase()}`)
  }
  for (const i of items) {
    if (i.status === 'confirmed' || i.status === 'excluded') continue
    if (['Page count', 'Feature', 'Deadline', 'Definition of done', 'Content responsibility'].includes(i.category)) {
      add(`${i.category}: ${TBC}`, true)
    }
  }
  return list
}

const QUESTION_BANK: Record<string, { text: string; priority: Priority }> = {
  'Project type': { text: 'What exactly are we building — a website, a web app, or a single landing page?', priority: 'high' },
  'Page count': { text: 'Which pages do you need? Please list them (e.g. Home, About, Services, Contact).', priority: 'high' },
  Feature: { text: 'What should visitors be able to do on the site (contact you, book, buy, sign up)?', priority: 'high' },
  Deadline: { text: 'What is the exact launch date, and is it fixed or flexible?', priority: 'high' },
  'Definition of done': { text: 'How will we agree the work is finished — what must be true for sign-off, and how many revision rounds are included?', priority: 'high' },
  'Content responsibility': { text: 'Who will provide the text, images and logo — you, or should we source them?', priority: 'medium' },
  Budget: { text: 'What budget range are you working with?', priority: 'medium' },
  Audience: { text: 'Who is the main audience for this site?', priority: 'medium' },
  'Design direction': { text: 'Can you share two or three sites you like, plus any brand colours or logo files?', priority: 'medium' },
  'Hosting & launch': { text: 'Do you already have a domain and hosting, or should we set those up?', priority: 'low' },
  'Platform / tech': { text: 'Do you need a specific platform (e.g. WordPress, Shopify), or can we choose?', priority: 'low' },
  Devices: { text: 'Should the site be fully optimised for mobile as well as desktop?', priority: 'low' },
}

function buildQuestions(items: ReviewItem[], vague: VagueTerm[]): Question[] {
  const order: Record<Priority, number> = { high: 0, medium: 1, low: 2 }
  const qs: Question[] = []
  const used = new Set<string>()
  let n = 0
  for (const i of items) {
    if (i.status === 'confirmed' || i.status === 'excluded' || used.has(i.category)) continue
    if (i.category === 'Feature' && i.status === 'unclear' && i.value) {
      qs.push({ id: `q${n++}`, text: `Is "${i.value}" required for launch, or optional?`, priority: 'medium', reason: `Unclear: "${i.quote}"` })
      continue
    }
    const bank = QUESTION_BANK[i.category]
    if (!bank) continue
    used.add(i.category)
    qs.push({ id: `q${n++}`, text: bank.text, priority: bank.priority, reason: i.status === 'unclear' ? `Unclear: "${i.citation?.phrase}"` : `Missing: ${i.category.toLowerCase()}` })
  }
  for (const v of vague) {
    if (/quick|fast|asap|soon|urgent|as soon/i.test(v.term) && used.has('Deadline')) continue
    if (/modern|sleek|clean|beautiful|professional|nice|cool/i.test(v.term) && used.has('Design direction')) continue
    qs.push({
      id: `q${n++}`,
      text: `When you say "${v.term}"${v.expanded ? ` (${v.expanded})` : ''}, what exactly do you mean?`,
      priority: 'low',
      reason: `Vague term: "${v.term}"`,
    })
  }
  return qs.sort((a, b) => order[a.priority] - order[b.priority]).slice(0, 8)
}

export function briefToMarkdown(brief: BriefField[], checklist: ChecklistItem[], questions: Question[], original: string) {
  const lines = ['# Project brief (draft)', '', '> Generated by BriefReady. Fields marked "To be confirmed" need the client\'s answer.', '']
  for (const f of brief) lines.push(`- **${f.label}:** ${f.value}`)
  lines.push('', '## Deliverables checklist')
  for (const c of checklist) lines.push(`- [${c.done ? 'x' : ' '}] ${c.text}`)
  lines.push('', '## Questions for the client')
  questions.forEach((q, i) => lines.push(`${i + 1}. ${q.text}`))
  lines.push('', '## Original request', '', ...original.split('\n').map((l) => `> ${l}`))
  return lines.join('\n')
}
