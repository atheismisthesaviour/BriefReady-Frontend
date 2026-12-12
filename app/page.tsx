import { Analytics } from '@vercel/analytics/next'
import { BriefReadyLanding } from '@/components/landing/briefready-landing'

export default function Page() {
  return (
    <>
      <BriefReadyLanding />
      {process.env.NODE_ENV === 'production' && process.env.VERCEL === '1' && <Analytics />}
    </>
  )
}
