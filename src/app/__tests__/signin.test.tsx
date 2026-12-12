// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SignInView } from '../SignInView'

const pushMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}))

describe('SignInView', () => {
  afterEach(() => {
    cleanup()
    pushMock.mockReset()
  })

  it('validates email and password and navigates to /app on valid submit', () => {
    render(<SignInView />)

    expect(screen.getByRole('link', { name: /briefready/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /^features$/i })).toHaveAttribute('href', '/app')
    expect(screen.getByRole('link', { name: /continue to features/i })).toHaveAttribute('href', '/app')

    const submitBtn = screen.getByRole('button', { name: /^sign in$/i })

    fireEvent.click(submitBtn)
    expect(screen.getByRole('alert')).toHaveTextContent(/valid email/i)
    expect(pushMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'alex@example.com' } })
    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '123' } })
    fireEvent.click(submitBtn)
    expect(screen.getByRole('alert')).toHaveTextContent(/at least 6 characters/i)
    expect(pushMock).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'secret12' } })
    fireEvent.click(submitBtn)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(pushMock).toHaveBeenCalledWith('/app')
  })
})
