import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroScrollExperience } from "@/components/landing/HeroScrollExperience";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { LandingShowcase } from "@/components/landing/LandingShowcase";
import { TeamSection } from "@/components/landing/TeamSection";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8F0E3] text-[#292A27] flex flex-col">
      {/* Fixed Header */}
      <LandingHeader />

      <main className="flex-1">
        {/* SECTION 1 — Full-screen boy-and-cat scroll-animation experience */}
        <HeroScrollExperience />

        {/* SECTION 2 — Three original cards followed by the black CTA box */}
        <section id="section-cards" className="pt-8 sm:pt-12 pb-16 sm:pb-20">
          <LandingShowcase />

          {/* Black CTA Box */}
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6">
            <div className="rounded-3xl bg-[#292A27] text-[#F8F0E3] px-6 py-10 sm:px-12 sm:py-14 text-center shadow-[0_22px_50px_-20px_rgba(41,42,39,0.45)]">
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Ask before work starts,{" "}
                <span className="font-editorial italic text-[#D98262]">
                  not after.
                </span>
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#E8D8C3] max-w-xl mx-auto">
                Open the workspace to start a new brief or inspect the complete
                7-step BriefReady review flow.
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-full bg-[#B9512D] px-7 py-3 text-sm sm:text-base font-semibold text-[#FFFDF9] hover:bg-[#D98262] transition-colors"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/request-input"
                  className="inline-flex items-center gap-2 rounded-full border border-[#5C5952] bg-transparent px-6 py-3 text-sm sm:text-base font-semibold text-[#F8F0E3] hover:bg-[#3A3B37] transition-colors"
                >
                  Create Request
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3 — Team names at the very bottom */}
        <TeamSection />
      </main>
    </div>
  );
}
