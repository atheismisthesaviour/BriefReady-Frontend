import type { Metadata } from 'next'
import '@/src/app/workspace.css'
import { BriefWorkspace } from '@/src/app/BriefWorkspace'
import { ErrorBoundary } from '@/src/app/ErrorBoundary'

export const metadata: Metadata = {
  title: 'BriefReady — Workspace',
  description: 'Paste a client request and review Confirmed, Unclear, Missing, and Not requested points in your browser.',
  icons: {
    icon: '/icon.svg',
  },
}

export default function AppPage() {
  return (
    <ErrorBoundary>
      <BriefWorkspace />
    </ErrorBoundary>
  )
}
