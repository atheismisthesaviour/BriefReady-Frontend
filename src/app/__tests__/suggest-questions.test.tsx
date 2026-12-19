// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BriefWorkspace } from '../BriefWorkspace'
import { CHECKLIST_ID_SET, LABEL_SET, PROJECT_TYPE_ID_SET } from '../suggest-payload'

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe('Suggest questions privacy, staging, and fallback', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    window.scrollTo = vi.fn()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('inspects the outgoing request and fails if it contains any part of the client message', async () => {
    const clientMessage =
      'Hello, I am Priya Kowalski from Velvet Espresso Bakery (priya@velvetbakery.example, phone 9876543210). Build an interactive website by Tuesday 15th May for $4,500.'

    let capturedUrl = ''
    let capturedMethod = ''
    let capturedBodyText = ''

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = typeof input === 'string' ? input : input.toString()
      capturedMethod = init?.method ?? 'GET'
      capturedBodyText = typeof init?.body === 'string' ? init.body : ''

      return Response.json({
        suggestions: [
          { text: 'Should menus or seasonal specials be editable?', priority: 'medium' },
        ].map((item, idx) => ({ id: `sug-${idx}`, ...item })),
      })
    })
    vi.stubGlobal('fetch', fetchMock)

    render(<BriefWorkspace />)
    // Visible right on the initial screen (disabled until a message is analysed)
    expect(screen.getByRole('button', { name: /suggest questions/i })).toBeDisabled()

    fireEvent.change(screen.getByLabelText(/client message/i), {
      target: { value: clientMessage },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))
    // Button is enabled and visible directly after Analyse without opening the Questions tab first
    expect(screen.getByRole('button', { name: /suggest questions/i })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: /suggest questions/i }))

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))

    expect(capturedUrl).toBe('/api/suggest-questions')
    expect(capturedMethod).toBe('POST')

    // Assert every private/distinctive token and word from the client message is absent
    const forbiddenFragments = [
      'Priya',
      'Kowalski',
      'Velvet',
      'Espresso',
      'Bakery',
      'priya@velvetbakery.example',
      '9876543210',
      'Tuesday',
      '15th',
      'May',
      '4,500',
      '4500',
      'interactive',
      'Hello',
    ]
    const lowerBody = capturedBodyText.toLowerCase()
    for (const fragment of forbiddenFragments) {
      expect(lowerBody).not.toContain(fragment.toLowerCase())
    }

    // Assert exact enum-only schema
    const parsed = JSON.parse(capturedBodyText) as {
      projectType: string
      items: Array<Record<string, unknown>>
    }
    expect(Object.keys(parsed).sort()).toEqual(['items', 'projectType'])
    expect(PROJECT_TYPE_ID_SET.has(parsed.projectType)).toBe(true)
    expect(parsed.items.length).toBeGreaterThan(0)
    for (const item of parsed.items) {
      expect(Object.keys(item).sort()).toEqual(['checklistId', 'label'])
      expect(CHECKLIST_ID_SET.has(String(item.checklistId))).toBe(true)
      expect(LABEL_SET.has(String(item.label))).toBe(true)
    }
  })

  it('marks results Suggested, adds them to Questions only when clicked, and never adds them to Brief', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json({
          suggestions: [
            {
              id: 'sug-1',
              text: 'Do you need a staging environment before launch?',
              priority: 'low',
            },
            {
              id: 'sug-2',
              text: 'Who handles analytics setup and cookie consent?',
              priority: 'medium',
            },
          ],
        })
      )
    )

    render(<BriefWorkspace />)
    fireEvent.change(screen.getByLabelText(/client message/i), {
      target: { value: 'Build a website with a contact form.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))

    const briefTabBefore = screen.getByRole('tab', { name: /questions/i }).textContent
    const initialCountMatch = briefTabBefore?.match(/\((\d+)\)/)
    const initialQuestionCount = Number(initialCountMatch?.[1] ?? '0')

    fireEvent.click(screen.getByRole('tab', { name: /questions/i }))
    fireEvent.click(screen.getByRole('button', { name: /suggest questions/i }))

    const suggestedRegion = await screen.findByRole('region', { name: /suggested questions/i })
    expect(
      within(suggestedRegion).getByText('Do you need a staging environment before launch?')
    ).toBeInTheDocument()
    expect(within(suggestedRegion).getAllByText('Suggested')).toHaveLength(2)

    // Still not in Questions list until user clicks Add
    expect(screen.getByRole('tab', { name: /questions/i }).textContent).toContain(
      `(${initialQuestionCount})`
    )

    // Add first suggestion; dismiss second
    fireEvent.click(within(suggestedRegion).getByRole('button', { name: 'Add suggested question 1' }))
    expect(screen.getByRole('tab', { name: /questions/i }).textContent).toContain(
      `(${initialQuestionCount + 1})`
    )
    expect(
      screen.getByDisplayValue('Do you need a staging environment before launch?')
    ).toBeInTheDocument()
    // Remains badged Suggested in the question list
    expect(screen.getAllByText('Suggested').length).toBeGreaterThanOrEqual(1)

    fireEvent.click(
      within(suggestedRegion).getByRole('button', { name: 'Dismiss suggested question 1' })
    )
    expect(screen.queryByRole('region', { name: /suggested questions/i })).not.toBeInTheDocument()

    // Brief never contains suggested text
    fireEvent.click(screen.getByRole('tab', { name: /^brief$/i }))
    const briefInputs = screen.getAllByRole('textbox') as HTMLTextAreaElement[]
    for (const field of briefInputs) {
      expect(field.value).not.toContain('staging environment')
      expect(field.value).not.toContain('analytics setup')
    }
  })

  it('keeps the rest of the app working normally when the API key is missing or fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json(
          {
            error: 'Suggestions are unavailable because OpenRouter is not configured.',
            code: 'not_configured',
          },
          { status: 503 }
        )
      )
    )

    render(<BriefWorkspace />)
    fireEvent.change(screen.getByLabelText(/client message/i), {
      target: { value: 'Build a website with a contact form.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))
    fireEvent.click(screen.getByRole('tab', { name: /questions/i }))
    fireEvent.click(screen.getByRole('button', { name: /suggest questions/i }))

    expect(await screen.findByRole('status')).toHaveTextContent(/not configured/i)

    // Rest of app (adding manual questions, editing Brief) still works
    fireEvent.change(screen.getByPlaceholderText(/add a question/i), {
      target: { value: 'Manual fallback question?' },
    })
    fireEvent.click(screen.getByRole('button', { name: /add question/i }))
    expect(screen.getByDisplayValue('Manual fallback question?')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('tab', { name: /^brief$/i }))
    expect(screen.getByLabelText(/^project$/i)).toBeInTheDocument()
  })
})
