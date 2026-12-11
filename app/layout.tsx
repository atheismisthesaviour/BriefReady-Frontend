import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Space_Grotesk } from 'next/font/google'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-space-grotesk',
})

export const metadata: Metadata = {
  title: 'BriefReady — An editable brief, without guessing.',
  description:
    'An editable brief, without guessing. Turn a client message into Confirmed, Unclear, and Missing items in your browser.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#EB5D33',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={spaceGrotesk.variable}>
      <body className="bg-wall text-ink font-sans antialiased selection:bg-ink selection:text-cream">
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
