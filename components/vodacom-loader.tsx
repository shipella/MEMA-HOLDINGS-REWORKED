import Image from 'next/image'

/**
 * VodacomLoader â€” MEMA route / Suspense fallback loader.
 *
 * meng-to animation-systems: single 0.8s transform-only spin primitive
 * (vodacom-spin in app/globals.css) + reduced-motion static fallback.
 * tailwindcss: layout via utilities, motion via .mema-* CSS classes
 * so the PHP mirror (views/partials/loader.php) stays identical.
 */

export interface VodacomLoaderProps {
  /** Accessible status text shown under the spinner. */
  message?: string
}

export default function VodacomLoader({ message = 'Loadingâ€¦' }: VodacomLoaderProps) {
  return (
    <div className="mema-loader-overlay" role="status" aria-busy="true" aria-live="polite">
      <div className="mema-loader-inner">
        <div className="mema-spinner" aria-hidden="true" />
        <Image
          src="/media/mema-logo-transparent.png"
          alt="MEMA"
          width={120}
          height={48}
          className="mema-loader-logo"
          priority
        />
        <p className="mema-loader-message">{message}</p>
        <span className="mema-partner-pill">Vodacom Business Partner</span>
      </div>
    </div>
  )
}
