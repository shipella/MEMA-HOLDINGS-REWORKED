import type { Metadata, Viewport } from 'next'
import { Space_Grotesk, Playfair_Display, Syne, Manrope, Poppins, Open_Sans } from 'next/font/google'
import { Toaster } from 'sonner'
import { CartProvider } from '@/hooks/use-cart'
import './globals.css'
import '@/styles/rework.css'
import '@/styles/cinematic.css'
import '@/styles/vodacom.css'
import '@/styles/reading-type.css'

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

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
})

const openSans = Open_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-opensans",
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_BASE_URL || 'https://mema.co.tz'),
  title: 'MEMA Holdings | Connectivity, Payments & Agricultural Markets',
  description: 'MEMA Holdings Limited - A multi-product company offering Vodacom partnership products including FWA routers, Lipa Kwa Simu, M2M solutions, M-Kulima, and premium agricultural commodities from Tanzania.',
  keywords: ['MEMA Holdings', 'Vodacom Tanzania', '5G Router', '4G Router', 'Agri-Business', 'Tanzania', 'M-Kulima', 'Lipa Kwa Simu'],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: '/apple-icon.png',
  },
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
    <html lang="en" data-type="service" className={`${spaceGrotesk.variable} ${playfairDisplay.variable} ${syne.variable} ${manrope.variable} ${poppins.variable} ${openSans.variable}`}>
      <body className="font-sans antialiased">
        <CartProvider>{children}</CartProvider>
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
      </body>
    </html>
  )
}
