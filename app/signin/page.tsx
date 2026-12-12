import type { Metadata } from 'next'
import '@/src/app/workspace.css'
import { ErrorBoundary } from '@/src/app/ErrorBoundary'
import { SignInView } from '@/src/app/SignInView'

export const metadata: Metadata = {
  title: 'BriefReady — Sign in',
  description: 'Sign in locally to open the BriefReady features workspace.',
  icons: {
    icon: '/icon.svg',
  },
}

export default function SignInPage() {
  return (
    <ErrorBoundary>
      <SignInView />
    </ErrorBoundary>
  )
}
