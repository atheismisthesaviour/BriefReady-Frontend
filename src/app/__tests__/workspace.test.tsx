// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BriefWorkspace } from '../BriefWorkspace'
import { ErrorBoundary } from '../ErrorBoundary'

// Mock next/link cleanly for jsdom component tests
vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe('BriefWorkspace component & every button', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn()
    window.scrollTo = vi.fn()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('supports paste buttons: Try an example, Clear, Analyse (disabled when empty), and Vague words panel buttons', () => {
    render(<BriefWorkspace />)

    const analyseBtn = screen.getByRole('button', { name: /analyse/i })
    const clearBtn = screen.getByRole('button', { name: /clear/i })
    const exampleBtn = screen.getByRole('button', { name: /try an example/i })

    expect(analyseBtn).toBeDisabled()
    expect(clearBtn).toBeDisabled()

    // Vague words panel: toggle, add, remove, reset
    const vagueToggle = screen.getByRole('button', { name: /vague words/i })
    fireEvent.click(vagueToggle)
    const vagueInput = screen.getByPlaceholderText(/add word/i)
    fireEvent.change(vagueInput, { target: { value: 'trendy' } })
    const vagueForm = vagueInput.closest('form')!
    fireEvent.click(within(vagueForm).getByRole('button', { name: /^add$/i }))
    expect(screen.getByText('trendy')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /remove vague word "trendy"/i }))
    expect(screen.queryByText('trendy')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }))
    expect(screen.getByRole('button', { name: /vague words \(23\)/i })).toBeInTheDocument()

    // Try an example & Clear
    fireEvent.click(exampleBtn)
    const textarea = screen.getByLabelText(/client message/i) as HTMLTextAreaElement
    expect(textarea.value.length).toBeGreaterThan(20)
    expect(analyseBtn).toBeEnabled()

    fireEvent.click(clearBtn)
    expect(textarea.value).toBe('')
    expect(analyseBtn).toBeDisabled()
  })

  it('supports points editing, relabelling, deleting, adding, bidirectional highlight, and re-analyse confirmation', () => {
    render(<BriefWorkspace />)
    const textarea = screen.getByLabelText(/client message/i)
    fireEvent.change(textarea, {
      target: { value: 'Build a website with a form. Make it modern.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))

    // Bidirectional highlight: clicking quote in message selects point, clicking point toggles
    const msgRegion = screen.getByRole('region', { name: /original message/i })
    const quoteButtons = within(msgRegion).getAllByRole('button')
    expect(quoteButtons.length).toBeGreaterThan(0)
    fireEvent.click(quoteButtons[0])
    expect(quoteButtons[0]).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(quoteButtons[0])
    expect(quoteButtons[0]).toHaveAttribute('aria-pressed', 'false')

    // Add point (Cancel then Save point)
    fireEvent.click(screen.getByRole('button', { name: /add point/i }))
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }))
    fireEvent.click(screen.getByRole('button', { name: /add point/i }))
    fireEvent.change(screen.getByPlaceholderText(/client wants 5 pages/i), {
      target: { value: 'Client wants dark mode' },
    })
    fireEvent.click(screen.getByRole('button', { name: /save point/i }))
    expect(screen.getByText('Client wants dark mode')).toBeInTheDocument()
    expect(screen.getAllByText('Edited by you').length).toBeGreaterThanOrEqual(1)

    // Edit existing point (Cancel then Save)
    fireEvent.click(screen.getByRole('button', { name: /^edit form$/i }))
    fireEvent.click(screen.getByRole('button', { name: /^cancel$/i }))
    fireEvent.click(screen.getByRole('button', { name: /^edit form$/i }))
    const editBox = screen.getByLabelText(/edit point text/i)
    fireEvent.change(editBox, { target: { value: 'Enquiry form with email' } })
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }))
    expect(screen.getByText('Enquiry form with email')).toBeInTheDocument()

    // Relabel & Delete
    fireEvent.change(screen.getByLabelText(/relabel style/i), {
      target: { value: 'confirmed' },
    })
    fireEvent.click(screen.getByRole('button', { name: /delete budget/i }))

    // Re-analyse confirmation: Keep edits vs Replace edits
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))
    const alertDialog = screen.getByRole('alertdialog')
    expect(alertDialog).toBeInTheDocument()
    fireEvent.click(within(alertDialog).getByRole('button', { name: /keep edits/i }))
    expect(screen.getByText('Enquiry form with email')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))
    fireEvent.click(screen.getByRole('button', { name: /replace edits/i }))
    expect(screen.queryByText('Enquiry form with email')).not.toBeInTheDocument()
  })

  it('supports Brief, Checklist, Questions (edit, add, delete, reorder, reply loop), and all Copy buttons including Clipboard fallback', async () => {
    const writeTextMock = vi.fn().mockRejectedValue(new Error('Clipboard blocked'))
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    })
    const execMock = vi.fn().mockReturnValue(true)
    document.execCommand = execMock

    render(<BriefWorkspace />)
    fireEvent.change(screen.getByLabelText(/client message/i), {
      target: { value: 'Build a website. It should have a form.' },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))

    // Copy all (tests fallback path too)
    fireEvent.click(screen.getByRole('button', { name: /copy all/i }))
    await vi.waitFor(() => expect(execMock).toHaveBeenCalled())
    expect(screen.getByText('All copied')).toBeInTheDocument()

    // Brief tab + Copy brief
    fireEvent.click(screen.getByRole('tab', { name: /^brief$/i }))
    const styleField = screen.getByLabelText(/^style$/i) as HTMLTextAreaElement
    fireEvent.change(styleField, { target: { value: 'Minimal editorial' } })
    fireEvent.click(screen.getByRole('button', { name: /copy brief/i }))
    await vi.waitFor(() => expect(screen.getByText('Brief copied')).toBeInTheDocument())

    // Checklist tab + Toggle + Add + Delete + Copy checklist
    fireEvent.click(screen.getByRole('tab', { name: /^checklist$/i }))
    const checkboxes = screen.getAllByRole('checkbox')
    fireEvent.click(checkboxes[0])
    expect(checkboxes[0]).toBeChecked()

    fireEvent.change(screen.getByPlaceholderText(/add a deliverable/i), {
      target: { value: 'Run accessibility check' },
    })
    fireEvent.click(screen.getByRole('button', { name: /add item/i }))
    expect(screen.getByDisplayValue('Run accessibility check')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /delete "run accessibility check"/i }))
    expect(screen.queryByDisplayValue('Run accessibility check')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /copy checklist/i }))
    await vi.waitFor(() => expect(screen.getByText('Checklist copied')).toBeInTheDocument())

    // Questions tab: reorder up/down, add, delete, reply loop ("maybe 5 pages" vs "5 pages"), copy questions
    fireEvent.click(screen.getByRole('tab', { name: /questions/i }))

    const firstTextBefore = (screen.getByLabelText('Question 1') as HTMLTextAreaElement).value
    fireEvent.click(screen.getByRole('button', { name: 'Move question 1 down' }))
    const secondTextAfter = (screen.getByLabelText('Question 2') as HTMLTextAreaElement).value
    expect(secondTextAfter).toBe(firstTextBefore)

    fireEvent.click(screen.getByRole('button', { name: 'Move question 2 up' }))
    expect((screen.getByLabelText('Question 1') as HTMLTextAreaElement).value).toBe(firstTextBefore)

    // Add & delete manual question
    fireEvent.change(screen.getByPlaceholderText(/add a question/i), {
      target: { value: 'Do you own the domain?' },
    })
    fireEvent.click(screen.getByRole('button', { name: /add question/i }))
    expect(screen.getByDisplayValue('Do you own the domain?')).toBeInTheDocument()

    const qCount = screen.getAllByRole('button', { name: /delete question/i }).length
    fireEvent.click(screen.getByRole('button', { name: `Delete question ${qCount}` }))
    expect(screen.queryByDisplayValue('Do you own the domain?')).not.toBeInTheDocument()

    // Reply loop: "maybe 5 pages" stays Unclear, then "5 pages" becomes Confirmed without losing Brief's Style edit
    const pagesAnswerInput = screen.getByLabelText('Client answer for question 2')
    const applyButtons = screen.getAllByRole('button', { name: /apply reply/i })

    fireEvent.change(pagesAnswerInput, { target: { value: 'maybe 5 pages' } })
    fireEvent.click(applyButtons[1])

    fireEvent.click(screen.getByRole('tab', { name: /^brief$/i }))
    expect((screen.getByLabelText(/^pages$/i) as HTMLTextAreaElement).value).toBe('To be confirmed')
    // Manual style edit preserved!
    expect((screen.getByLabelText(/^style$/i) as HTMLTextAreaElement).value).toBe('Minimal editorial')

    // Now clear reply "5 pages" -> Confirmed
    fireEvent.click(screen.getByRole('tab', { name: /questions/i }))
    fireEvent.change(screen.getByLabelText('Client answer for question 2'), {
      target: { value: '5 pages' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: /apply reply/i })[1])

    fireEvent.click(screen.getByRole('tab', { name: /^brief$/i }))
    expect((screen.getByLabelText(/^pages$/i) as HTMLTextAreaElement).value).toBe('5 pages')
    expect((screen.getByLabelText(/^style$/i) as HTMLTextAreaElement).value).toBe('Minimal editorial')

    // Copy questions
    fireEvent.click(screen.getByRole('tab', { name: /questions/i }))
    fireEvent.click(screen.getByRole('button', { name: /copy questions/i }))
    await vi.waitFor(() => expect(screen.getByText('Questions copied')).toBeInTheDocument())
  })

  it('renders ErrorBoundary fallback and Reset workspace button recovers cleanly', () => {
    let shouldThrow = true
    function Boom() {
      if (shouldThrow) throw new Error('boom')
      return <p>Recovered ok</p>
    }
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    )

    expect(screen.getByRole('alert')).toBeInTheDocument()
    shouldThrow = false
    fireEvent.click(screen.getByRole('button', { name: /reset workspace/i }))
    expect(screen.getByText('Recovered ok')).toBeInTheDocument()
  })

  it('auto-detects project type, displays it, and lets the user change it', () => {
    render(<BriefWorkspace />)

    fireEvent.change(screen.getByLabelText(/client message/i), {
      target: { value: 'Can you edit my video and make it look better?' },
    })
    fireEvent.click(screen.getByRole('button', { name: /analyse/i }))

    const typeSelect = screen.getByLabelText(/project type/i) as HTMLSelectElement
    expect(typeSelect.value).toBe('video')
    expect(screen.getByText('Detected')).toBeInTheDocument()
    expect(screen.getByText('Raw footage')).toBeInTheDocument()

    // Change project type to general
    fireEvent.change(typeSelect, { target: { value: 'general' } })
    expect(typeSelect.value).toBe('general')
    expect(screen.getByText('Selected')).toBeInTheDocument()
    expect(screen.getByText('Deliverables')).toBeInTheDocument()
  })
})
