import { Hero } from '@/components/hero'
import { BriefTool } from '@/components/brief-tool'
import { HowItWorks } from '@/components/how-it-works'
import { SiteFooter } from '@/components/site-footer'
import { ProblemSection } from '@/components/problem-section'
import { Principles } from '@/components/principles'
import { TeamSection } from '@/components/team-section'

export default function Page() {
  return (
    <>
      <Hero />
      <main>
        <ProblemSection />
        <BriefTool />
        <HowItWorks />
        <Principles />
        <TeamSection />
      </main>
      <SiteFooter />
    </>
  )
}
