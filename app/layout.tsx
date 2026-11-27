import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { Space_Grotesk, Playfair_Display, Syne, Manrope } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { Toaster } from 'sonner'
import { CartProvider } from '@/hooks/use-cart'
import VodacomLoader from '@/components/vodacom-loader'
import './globals.css'

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
})

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
})

const syne = Syne({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-syne",
})

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
})

export const metadata: Metadata = {
  title: 'MEMA Holdings Limited | Multi-Product Company',
  description: 'MEMA Holdings Limited - A multi-product company offering Vodacom partnership products including FWA routers, Lipa Kwa Simu, M2M solutions, M-Kulima, and premium agricultural commodities from Tanzania.',
  keywords: ['MEMA Holdings', 'Vodacom Tanzania', '5G Router', '4G Router', 'Agri-Business', 'Tanzania', 'M-Kulima', 'Lipa Kwa Simu'],
}

export const viewport: Viewport = {
  themeColor: '#E60000',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${playfairDisplay.variable} ${syne.variable} ${manrope.variable}`}>
      <body className="font-sans antialiased">
        <Suspense fallback={<VodacomLoader />}>
          <CartProvider>{children}</CartProvider>
        </Suspense>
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
