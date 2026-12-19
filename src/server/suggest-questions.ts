import type { ChecklistId, Label, Priority, ProjectTypeId } from '@/src/engine'
import {
  CHECKLIST_ID_SET,
  LABEL_SET,
  MAX_SUGGEST_ITEMS,
  PRIORITY_SET,
  PROJECT_TYPE_ID_SET,
} from '@/src/app/suggest-payload'
import type {
  SuggestedQuestionItem,
  SuggestQuestionInputItem,
  SuggestQuestionsRequestPayload,
} from '@/src/app/suggest-payload'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions'
const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini'
const MAX_BODY_BYTES = 8192
const DEFAULT_TIMEOUT_MS = 8000
const DEFAULT_RATE_LIMIT = 10
const DEFAULT_RATE_WINDOW_MS = 60_000
const MAX_SUGGESTIONS = 5
const MAX_QUESTION_LENGTH = 220

type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string }

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function hasExactKeys(obj: Record<string, unknown>, allowed: readonly string[]): string | null {
  const allowedSet = new Set(allowed)
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) {
      return `Unknown field: ${key}`
    }
  }
  for (const key of allowed) {
    if (!(key in obj)) {
      return `Missing required field: ${key}`
    }
  }
  return null
}

export function validateSuggestRequest(raw: unknown): ValidationResult<SuggestQuestionsRequestPayload> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: 'Request body must be a JSON object.' }
  }

  const rootKeyErr = hasExactKeys(raw, ['projectType', 'items'])
  if (rootKeyErr) {
    return { ok: false, error: rootKeyErr }
  }

  if (typeof raw.projectType !== 'string' || !PROJECT_TYPE_ID_SET.has(raw.projectType)) {
    return { ok: false, error: 'Invalid projectType enum.' }
  }

  if (!Array.isArray(raw.items) || raw.items.length === 0 || raw.items.length > MAX_SUGGEST_ITEMS) {
    return { ok: false, error: `items must contain between 1 and ${MAX_SUGGEST_ITEMS} entries.` }
  }

  const validatedItems: SuggestQuestionInputItem[] = []
  for (let i = 0; i < raw.items.length; i++) {
    const entry = raw.items[i]
    if (!isPlainObject(entry)) {
      return { ok: false, error: `items[${i}] must be an object.` }
    }
    const itemKeyErr = hasExactKeys(entry, ['checklistId', 'label'])
    if (itemKeyErr) {
      return { ok: false, error: `items[${i}]: ${itemKeyErr}` }
    }
    if (typeof entry.checklistId !== 'string' || !CHECKLIST_ID_SET.has(entry.checklistId)) {
      return { ok: false, error: `items[${i}]: Invalid checklistId enum.` }
    }
    if (typeof entry.label !== 'string' || !LABEL_SET.has(entry.label)) {
      return { ok: false, error: `items[${i}]: Invalid label enum.` }
    }
    validatedItems.push({
      checklistId: entry.checklistId as ChecklistId,
      label: entry.label as Label,
    })
  }

  return {
    ok: true,
    data: {
      projectType: raw.projectType as ProjectTypeId,
      items: validatedItems,
    },
  }
}

function stableHash(input: string): string {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

export function validateModelSuggestionsReply(
  rawText: string
): ValidationResult<SuggestedQuestionItem[]> {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText.trim())
  } catch {
    return { ok: false, error: 'Model reply is not valid JSON.' }
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Model reply must be a JSON object.' }
  }

  const rootKeyErr = hasExactKeys(parsed, ['questions'])
  if (rootKeyErr) {
    return { ok: false, error: rootKeyErr }
  }

  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0 || parsed.questions.length > MAX_SUGGESTIONS) {
    return {
      ok: false,
      error: `Model questions must be an array of 1 to ${MAX_SUGGESTIONS} items.`,
    }
  }

  const seenTexts = new Set<string>()
  const suggestions: SuggestedQuestionItem[] = []

  for (let i = 0; i < parsed.questions.length; i++) {
    const q = parsed.questions[i]
    if (!isPlainObject(q)) {
      return { ok: false, error: `questions[${i}] must be an object.` }
    }
    const qKeyErr = hasExactKeys(q, ['text', 'priority'])
    if (qKeyErr) {
      return { ok: false, error: `questions[${i}]: ${qKeyErr}` }
    }
    if (typeof q.text !== 'string') {
      return { ok: false, error: `questions[${i}].text must be a string.` }
    }
    const trimmedText = q.text.trim()
    if (trimmedText.length < 8 || trimmedText.length > MAX_QUESTION_LENGTH) {
      return {
        ok: false,
        error: `questions[${i}].text must be between 8 and ${MAX_QUESTION_LENGTH} characters.`,
      }
    }
    if (/[\u0000-\u001F\u007F]/.test(trimmedText)) {
      return { ok: false, error: `questions[${i}].text contains control characters.` }
    }
    if (typeof q.priority !== 'string' || !PRIORITY_SET.has(q.priority)) {
      return { ok: false, error: `questions[${i}].priority must be high, medium, or low.` }
    }

    const dedupeKey = trimmedText.toLowerCase()
    if (seenTexts.has(dedupeKey)) continue
    seenTexts.add(dedupeKey)

    suggestions.push({
      id: `suggested-${suggestions.length + 1}-${stableHash(dedupeKey)}`,
      text: trimmedText,
      priority: q.priority as Priority,
    })
  }

  if (suggestions.length === 0) {
    return { ok: false, error: 'Model returned no valid unique questions.' }
  }

  return { ok: true, data: suggestions }
}

const rateBuckets = new Map<string, number[]>()

export function resetSuggestRateLimiter(): void {
  rateBuckets.clear()
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim()
    if (first) return first
  }
  const realIp = headers.get('x-real-ip')?.trim()
  if (realIp) return realIp
  return 'local'
}

export function checkRateLimit(
  clientKey: string,
  options: { now?: number; limit?: number; windowMs?: number } = {}
): { allowed: boolean; retryAfterSeconds: number } {
  const now = options.now ?? Date.now()
  const limit = options.limit ?? DEFAULT_RATE_LIMIT
  const windowMs = options.windowMs ?? DEFAULT_RATE_WINDOW_MS
  const cutoff = now - windowMs

  if (rateBuckets.size > 1000) {
    for (const [key, timestamps] of rateBuckets.entries()) {
      const fresh = timestamps.filter((t) => t > cutoff)
      if (fresh.length === 0) {
        rateBuckets.delete(key)
      } else {
        rateBuckets.set(key, fresh)
      }
    }
  }

  const existing = rateBuckets.get(clientKey) ?? []
  const recent = existing.filter((t) => t > cutoff)

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now
    const retryAfterMs = Math.max(1000, oldest + windowMs - now)
    rateBuckets.set(clientKey, recent)
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    }
  }

  recent.push(now)
  rateBuckets.set(clientKey, recent)
  return { allowed: true, retryAfterSeconds: 0 }
}

export interface SuggestHandlerDeps {
  fetchImpl?: typeof fetch
  env?: Record<string, string | undefined>
  timeoutMs?: number
  rateLimit?: number
  rateWindowMs?: number
  now?: number
}

const SYSTEM_PROMPT = [
  'You assist a freelancer clarifying project scope using ONLY structured enum statuses.',
  'Return strictly valid JSON matching: {"questions":[{"text":string,"priority":"high"|"medium"|"low"}]}.',
  'Suggest 2 to 4 concise follow-up questions tailored to the projectType and unclear/missing items.',
  'Rules: no markdown, no code fences, no extra JSON keys, each question under 200 characters.',
].join(' ')

export async function handleSuggestQuestionsRequest(
  request: Request,
  deps: SuggestHandlerDeps = {}
): Promise<Response> {
  const env = deps.env ?? process.env
  const fetchImpl = deps.fetchImpl ?? fetch
  const timeoutMs = deps.timeoutMs ?? DEFAULT_TIMEOUT_MS

  const clientIp = extractClientIp(request.headers)
  const rate = checkRateLimit(clientIp, {
    now: deps.now,
    limit: deps.rateLimit,
    windowMs: deps.rateWindowMs,
  })
  if (!rate.allowed) {
    return Response.json(
      { error: 'Too many suggestion requests. Please wait and try again.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rate.retryAfterSeconds) },
      }
    )
  }

  let rawBodyText: string
  try {
    rawBodyText = await request.text()
  } catch {
    return Response.json({ error: 'Unable to read request body.' }, { status: 400 })
  }

  if (new TextEncoder().encode(rawBodyText).length > MAX_BODY_BYTES) {
    return Response.json({ error: 'Request payload is too large.' }, { status: 413 })
  }

  let parsedBody: unknown
  try {
    parsedBody = JSON.parse(rawBodyText)
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  const validation = validateSuggestRequest(parsedBody)
  if (!validation.ok) {
    return Response.json({ error: validation.error }, { status: 400 })
  }

  const apiKey = env.OPENROUTER_API_KEY?.trim()
  if (!apiKey) {
    return Response.json(
      {
        error: 'Suggestions are unavailable because OpenRouter is not configured.',
        code: 'not_configured',
      },
      { status: 503 }
    )
  }

  const model = env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const upstreamRes = await fetchImpl(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'BriefReady',
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_tokens: 450,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: JSON.stringify(validation.data) },
        ],
      }),
      signal: controller.signal,
    })

    if (!upstreamRes.ok) {
      return Response.json(
        { error: 'AI suggestion service returned an error.' },
        { status: 502 }
      )
    }

    const upstreamJson: unknown = await upstreamRes.json()
    if (!isPlainObject(upstreamJson) || !Array.isArray(upstreamJson.choices)) {
      return Response.json({ error: 'Invalid response from AI provider.' }, { status: 502 })
    }

    const firstChoice = upstreamJson.choices[0]
    if (
      !isPlainObject(firstChoice) ||
      !isPlainObject(firstChoice.message) ||
      typeof firstChoice.message.content !== 'string'
    ) {
      return Response.json({ error: 'AI provider returned no question content.' }, { status: 502 })
    }

    const replyCheck = validateModelSuggestionsReply(firstChoice.message.content)
    if (!replyCheck.ok) {
      return Response.json(
        { error: `Invalid model suggestion format: ${replyCheck.error}` },
        { status: 502 }
      )
    }

    return Response.json({ suggestions: replyCheck.data }, { status: 200 })
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return Response.json({ error: 'AI suggestion request timed out.' }, { status: 504 })
    }
    return Response.json({ error: 'Failed to reach AI suggestion service.' }, { status: 502 })
  } finally {
    clearTimeout(timer)
  }
}
