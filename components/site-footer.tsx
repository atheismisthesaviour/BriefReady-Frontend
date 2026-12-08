export function SiteFooter() {
  return (
    <footer className="bg-foreground text-background">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-8 text-sm md:flex-row md:items-center md:justify-between">
        <p className="font-display text-lg font-bold">BriefReady</p>
        <p className="opacity-70">Built for the BriefReady hackathon challenge. Your text never leaves the browser.</p>
      </div>
    </footer>
  )
}
