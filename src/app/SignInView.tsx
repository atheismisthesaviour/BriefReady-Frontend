'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function SignInView() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedEmail = email.trim()
    if (!EMAIL_RE.test(trimmedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }
    setError(null)
    router.push('/app')
  }

  return (
    <div className="briefready-workspace flex flex-col">
      <header className="border-b border-[#111314]/15 bg-[#EB5D33] text-[#111314]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 md:px-10">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-4 text-xs font-semibold text-[#111314] hover:bg-[#111314] hover:text-[#FBF7EE]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>BriefReady</span>
          </Link>

          <Link
            href="/app"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#111314] px-4 text-xs font-semibold text-[#FBF7EE] hover:opacity-90"
          >
            <span>Features</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <section
          aria-labelledby="signin-heading"
          className="flex flex-col gap-6 rounded-2xl border border-[#111314]/15 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-1.5">
            <h1 id="signin-heading" className="text-2xl font-bold tracking-tight text-[#111314]">
              Sign in
            </h1>
            <p className="text-xs text-[#111314]/70">
              Local session only — nothing is stored or sent over the network.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="signin-email" className="text-xs font-semibold text-[#111314]">
                Email
              </label>
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="min-h-[44px] w-full rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3.5 text-sm text-[#111314]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="signin-password" className="text-xs font-semibold text-[#111314]">
                Password
              </label>
              <input
                id="signin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="min-h-[44px] w-full rounded-xl border border-[#111314]/25 bg-[#FBF7EE] px-3.5 text-sm text-[#111314]"
              />
            </div>

            {error && (
              <p role="alert" className="text-xs font-semibold text-[#b3261e]">
                {error}
              </p>
            )}

            <button
              type="submit"
              style={{
                ['--ws-sweep-bg' as string]: '#EB5D33',
                ['--ws-sweep-ink' as string]: '#111314',
              }}
              className="ws-btn-sweep mt-1 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border-2 border-[#111314] bg-[#111314] px-6 text-sm font-semibold text-[#FBF7EE]"
            >
              Sign in
            </button>
          </form>

          <div className="border-t border-[#111314]/10 pt-4">
            <Link
              href="/app"
              className="ws-btn-sweep inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#111314]/25 bg-[#FBF7EE] px-5 text-xs font-semibold text-[#111314]"
            >
              <span>Continue to Features</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  )
}
