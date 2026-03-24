import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Playfair_Display } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import './globals.css'

const spaceGrotesk = Space_Grotesk({ 
  subsets: ["latin"],
  variable: "--font-space-grotesk",
})

const playfairDisplay = Playfair_Display({ 
  subsets: ["latin"],
  variable: "--font-playfair",
})

export const metadata: Metadata = {
  title: 'MEMA Holdings Limited | Multi-Product Company',
  description: 'MEMA Holdings Limited - A multi-product company offering Vodacom partnership products including FWA routers, Lipa Kwa Simu, M2M solutions, M-Kulima, and premium agricultural commodities from Tanzania.',
  keywords: ['MEMA Holdings', 'Vodacom Tanzania', '5G Router', '4G Router', 'Agri-Business', 'Tanzania', 'M-Kulima', 'Lipa Kwa Simu'],
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${playfairDisplay.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Toaster 
          position="top-right"
          richColors
          toastOptions={{
            style: {
              background: 'var(--card)',
              border: '1px solid var(--border)',
            },
          }}
        />
        <Analytics />
      </body>
    </html>
  )
}
