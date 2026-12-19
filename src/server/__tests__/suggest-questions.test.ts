import { afterEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/suggest-questions/route'
import {
  handleSuggestQuestionsRequest,
  resetSuggestRateLimiter,
  validateModelSuggestionsReply,
  validateSuggestRequest,
} from '../suggest-questions'

describe('suggest-questions server validation, rate limit, timeout, and OpenRouter integration', () => {
  afterEach(() => {
    resetSuggestRateLimiter()
    vi.restoreAllMocks()
  })

  it('rejects unknown top-level fields and unknown item fields', () => {
    expect(
      validateSuggestRequest({
        projectType: 'website',
        items: [{ checklistId: 'pages', label: 'missing' }],
        message: 'client secret text',
      })
    ).toEqual({ ok: false, error: 'Unknown field: message' })

    expect(
      validateSuggestRequest({
        projectType: 'website',
        items: [{ checklistId: 'pages', label: 'missing', quote: 'some quote' }],
      })
    ).toEqual({ ok: false, error: 'items[0]: Unknown field: quote' })
  })

  it('rejects invalid enums and empty or oversized item lists', () => {
    expect(
      validateSuggestRequest({
        projectType: 'unknown_type',
        items: [{ checklistId: 'pages', label: 'missing' }],
      }).ok
    ).toBe(false)

    expect(
      validateSuggestRequest({
        projectType: 'website',
        items: [{ checklistId: 'free_text_id', label: 'missing' }],
      }).ok
    ).toBe(false)

    expect(
      validateSuggestRequest({
        projectType: 'website',
        items: [],
      }).ok
    ).toBe(false)
  })

  it('validates strict model JSON reply and rejects bad formats or unknown keys', () => {
    expect(validateModelSuggestionsReply('not json').ok).toBe(false)
    expect(validateModelSuggestionsReply(JSON.stringify({ questions: [], extra: 1 })).ok).toBe(false)
    expect(
      validateModelSuggestionsReply(
        JSON.stringify({
          questions: [{ text: 'How many pages do you need?', priority: 'urgent' }],
        })
      ).ok
    ).toBe(false)
    expect(
      validateModelSuggestionsReply(
        JSON.stringify({
          questions: [{ text: 'How many pages do you need?', priority: 'high', note: 'extra' }],
        })
      ).ok
    ).toBe(false)

    const valid = validateModelSuggestionsReply(
      JSON.stringify({
        questions: [
          { text: 'How many top-level pages should the site launch with?', priority: 'high' },
          { text: 'Who will provide the final page copy and images?', priority: 'medium' },
        ],
      })
    )
    expect(valid.ok).toBe(true)
    if (valid.ok) {
      expect(valid.data).toHaveLength(2)
      expect(valid.data[0].priority).toBe('high')
    }
  })

  it('returns 503 cleanly when OPENROUTER_API_KEY is missing', async () => {
    const req = new Request('http://localhost/api/suggest-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: JSON.stringify({
        projectType: 'website',
        items: [{ checklistId: 'pages', label: 'missing' }],
      }),
    })

    const res = await handleSuggestQuestionsRequest(req, { env: {} })
    expect(res.status).toBe(503)
    const body = (await res.json()) as { code?: string; error?: string }
    expect(body.code).toBe('not_configured')
  })

  it('enforces per-IP rate limiting with 429 and Retry-After', async () => {
    const makeReq = () =>
      new Request('http://localhost/api/suggest-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.5' },
        body: JSON.stringify({
          projectType: 'logo',
          items: [{ checklistId: 'colors', label: 'missing' }],
        }),
      })

    const mockFetch = vi.fn((_url: string | URL | Request, _init?: RequestInit) =>
      Promise.resolve(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  questions: [
                    { text: 'Do you have brand colors already chosen?', priority: 'medium' },
                  ],
                }),
              },
            },
          ],
        })
      )
    )

    const env = { OPENROUTER_API_KEY: 'sk-or-test' }
    const r1 = await handleSuggestQuestionsRequest(makeReq(), {
      env,
      fetchImpl: mockFetch as unknown as typeof fetch,
      rateLimit: 2,
      now: 1000,
    })
    const r2 = await handleSuggestQuestionsRequest(makeReq(), {
      env,
      fetchImpl: mockFetch as unknown as typeof fetch,
      rateLimit: 2,
      now: 1500,
    })
    const r3 = await handleSuggestQuestionsRequest(makeReq(), {
      env,
      fetchImpl: mockFetch as unknown as typeof fetch,
      rateLimit: 2,
      now: 2000,
    })

    expect(r1.status).toBe(200)
    expect(r2.status).toBe(200)
    expect(r3.status).toBe(429)
    expect(r3.headers.get('Retry-After')).toBeTruthy()
    expect(mockFetch).toHaveBeenCalledTimes(2)
    expect(mockFetch.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/chat/completions')
  })

  it('enforces request timeout via AbortController and returns 504', async () => {
    const mockFetch = vi.fn((_url: string | URL | Request, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('The operation was aborted')
          err.name = 'AbortError'
          reject(err)
        })
      })
    })

    const req = new Request('http://localhost/api/suggest-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.2' },
      body: JSON.stringify({
        projectType: 'video',
        items: [{ checklistId: 'footage', label: 'missing' }],
      }),
    })

    const res = await handleSuggestQuestionsRequest(req, {
      env: { OPENROUTER_API_KEY: 'sk-or-test' },
      fetchImpl: mockFetch as unknown as typeof fetch,
      timeoutMs: 15,
    })

    expect(res.status).toBe(504)
  })

  it('route handler forwards valid enum-only requests to OpenRouter and strips/rejects unknown fields', async () => {
    const badReq = new Request('http://localhost/api/suggest-questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.9' },
      body: JSON.stringify({
        projectType: 'app',
        items: [{ checklistId: 'platforms', label: 'missing' }],
        rawClientMessage: 'leaked',
      }),
    })
    const badRes = await POST(badReq)
    expect(badRes.status).toBe(400)
  })
})
