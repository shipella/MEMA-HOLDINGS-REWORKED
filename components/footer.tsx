"use client"

import Image from "next/image"
import { ExternalLink, Award, MapPin, Phone, Mail, Clock, Truck, ShieldCheck, RotateCcw, Smartphone, CreditCard, Banknote } from "lucide-react"

const footerLinks = {
  Solutions: [
    { label: "All solutions", href: "/solutions" },
    { label: "VodaFibre & FWA", href: "/solutions" },
    { label: "SME Bundles", href: "/m2m/sme" },
    { label: "Devices & Routers", href: "/products" },
  ],
  "M2M & Internet": [
    { label: "M2M Overview", href: "/m2m" },
    { label: "FWA Internet", href: "/m2m/fwa" },
    { label: "IoT & Fleet", href: "/m2m/iot" },
    { label: "VodaFibre", href: "/m2m/vodafibre" },
  ],
  Lipa: [
    { label: "Lipa Till", href: "/lipa" },
    { label: "Lipa mdogo mdogo", href: "/lipa" },
    { label: "M-Pesa Payments", href: "/lipa" },
  ],
  "M-Kulima": [
    { label: "M-Kulima Platform", href: "/m-kulima" },
    { label: "G-Hub Digitisation", href: "/m-kulima" },
    { label: "Agri-Business", href: "/agri-business" },
  ],
  Company: [
    { label: "About MEMA", href: "/about" },
    { label: "Resources", href: "/blog" },
    { label: "Contact", href: "/contact" },
    { label: "Request a service", href: "/request-service" },
  ],
  Support: [
    { label: "Help centre", href: "/faq" },
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Talk to sales", href: "/contact" },
  ],
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913-.306-.789-.718-1.459-1.384-2.126C21.319 1.347 20.651.935 19.86.63c-.765-.297-1.636-.499-2.913-.558C15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 100-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 11-2.88 0 1.441 1.441 0 012.88 0z" />
    </svg>
  )
}

function XTwitterIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  )
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  )
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
    </svg>
  )
}

const socialLinks = [
  {
    label: "LinkedIn",
    href: "https://tz.linkedin.com/in/michael-kitulizo-27001960",
    icon: LinkedInIcon,
    hoverColor: "hover:bg-[#0077B5] hover:text-white",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/mema_holdings/",
    icon: InstagramIcon,
    hoverColor: "hover:bg-[#E4405F] hover:text-white",
  },
  {
    label: "X (Twitter)",
    href: "https://x.com/VodacomUnlimted",
    icon: XTwitterIcon,
    hoverColor: "hover:bg-foreground hover:text-background",
  },
  {
    label: "Facebook",
    href: "https://web.facebook.com/people/Vodacom-Unlimited-Certified-partner-MEMA/61574782637469/",
    icon: FacebookIcon,
    hoverColor: "hover:bg-[#1877F2] hover:text-white",
  },
]

export default function Footer() {
  return (
    <footer className="relative bg-[#25282b] pt-16 pb-8 text-white/70">
      <div className="mx-auto max-w-7xl px-6">
        {/* Articles & Awards Section */}
        <div className="mb-16 rounded-2xl glass-card p-8">
          <div className="flex items-center gap-2 mb-6">
            <Award className="h-6 w-6 text-primary" />
            <h3 className="text-xl font-bold text-foreground">Articles & Awards</h3>
          </div>
          <div className="flex flex-col lg:flex-row gap-8 items-center">
            <div className="flex-shrink-0">
              <Image
                src="/images/eagc-award.jpg"
                alt="EAGC Partnership Award"
                width={160}
                height={160}
                className="h-40 w-40 rounded-xl object-cover"
              />
            </div>
            <div className="flex-1">
              <h4 className="text-lg font-bold text-foreground mb-2">
                EAGC Partners with Vodacom and MEMA Holdings
              </h4>
              <p className="text-muted-foreground leading-relaxed mb-4">
                EAGC has partnered with Vodacom and MEMA Holdings in Tanzania to digitize G-Hub services through the M-Kulima platform, enabling members and farmers to benefit from faster payments, improved data management, and enhanced market access.
              </p>
              <a
                href="https://eagc.org/2026/02/03/eagc-has-partnered-with-vodacom-and-mema-holdings-in-tanzania-to-digitize-g-hub-services-through-the-m-kulima-platform-enabling-our-members-and-farmers-to-benefit-from-faster-payments-improved-data/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                Read Full Article <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-12 lg:flex-row lg:gap-20">
          {/* Brand — MEMA distinct from Vodacom Partner */}
          <div className="max-w-xs">
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="/assets/img/mema-logo.png"
                alt="MEMA Logo"
                width={48}
                height={48}
                className="h-10 w-auto rounded-md bg-white p-0.5"
              />
              <div>
                <p className="text-sm font-bold tracking-wider text-white uppercase">MEMA Holdings</p>
                <p className="text-[10px] tracking-widest text-white/70 uppercase">Limited</p>
              </div>
            </div>
            <span className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[#E60000]/60 bg-[#E60000]/10 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-white">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#E60000]" />
              Vodacom Tanzania Partner
            </span>
            <p className="text-sm text-white/70 leading-relaxed mb-4">
              A multi-product company offering Vodacom partnership products and premium agricultural commodities from Tanzania to the world.
            </p>

            {/* Contact details */}
            <div className="space-y-2 mb-6">
              <div className="flex items-center gap-2 text-sm text-white/70">
                <MapPin className="h-4 w-4 text-[#E60000] flex-shrink-0" />
                <span>Victoria House, 2nd Fl Wing B, New Bagamoyo Rd, Dar es Salaam</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Phone className="h-4 w-4 text-[#E60000] flex-shrink-0" />
                <a href="tel:+255655210316" className="transition-colors hover:text-white">+255 655 210 316</a>
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Mail className="h-4 w-4 text-[#E60000] flex-shrink-0" />
                <a href="mailto:info@mema.co.tz" className="transition-colors hover:text-white">info@mema.co.tz</a>
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Mail className="h-4 w-4 text-[#E60000] flex-shrink-0" />
                <a href="mailto:support@memaholdings.com" className="transition-colors hover:text-white">support@memaholdings.com</a>
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Clock className="h-4 w-4 text-[#E60000] flex-shrink-0" />
                <span>Mon-Fri: 8:00 AM - 4:00 PM</span>
              </div>
            </div>

            <p className="text-xs text-white font-semibold italic mb-6">
              {"\"Healthy is Our Wealthy\""}
            </p>

            {/* Socials — kept */}
            <div className="flex flex-wrap gap-2">
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white/70 transition-all duration-300 ${s.hoverColor}`}
                  aria-label={s.label}
                >
                  <s.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Links — Solutions / M2M / Lipa / M-Kulima / Company / Support */}
          <div className="flex-1 grid grid-cols-2 gap-8 sm:grid-cols-3 xl:grid-cols-6">
            {Object.entries(footerLinks).map(([category, links]) => (
              <div key={category}>
                <h4 className="mb-4 inline-block border-b-2 border-[#E60000] pb-1 text-sm font-bold text-white uppercase tracking-wider">
                  {category}
                </h4>
                <ul className="space-y-2">
                  {links.map((link) => (
                    <li key={link.label}>
                      {link.href.startsWith("http") ? (
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm text-white/70 transition-colors hover:text-white"
                        >
                          {link.label}
                          <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>
                      ) : (
                        <a
                          href={link.href}
                          className="text-sm text-white/70 transition-colors hover:text-white"
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Payments row — kept */}
        <div className="mt-12 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
          <span className="text-[12px] font-bold uppercase tracking-[0.16em] text-white/70">
            We accept
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E60000]/10 px-3 py-1.5 text-xs font-bold text-[#E60000]">
            <Smartphone className="h-3.5 w-3.5" aria-hidden /> M-Pesa
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground">
            <Smartphone className="h-3.5 w-3.5" aria-hidden /> Airtel Money
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground">
            <Smartphone className="h-3.5 w-3.5" aria-hidden /> Tigo Pesa
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground">
            <CreditCard className="h-3.5 w-3.5" aria-hidden /> Visa / Mastercard
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-foreground">
            <Banknote className="h-3.5 w-3.5" aria-hidden /> Cash on Delivery
          </span>
        </div>

        {/* Trust row — kept */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
            <Truck className="h-5 w-5 shrink-0 text-[#E60000]" aria-hidden />
            <div>
              <p className="text-sm font-bold text-white">Fast delivery</p>
              <p className="text-[12px] text-white/70">Free in Dar es Salaam</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#E60000]" aria-hidden />
            <div>
              <p className="text-sm font-bold text-white">Secure payments</p>
              <p className="text-[12px] text-white/70">M-Pesa, card & COD</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
            <RotateCcw className="h-5 w-5 shrink-0 text-[#E60000]" aria-hidden />
            <div>
              <p className="text-sm font-bold text-white">Easy returns</p>
              <p className="text-[12px] text-white/70">7-day device warranty check</p>
            </div>
          </div>
        </div>

        {/* Bottom bar — legal 12px */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <div>
            <p className="text-[12px] text-white/70">
              {'©'} {new Date().getFullYear()} MEMA Holdings Limited. All rights reserved.
            </p>
            <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-white/70">
              MEMA Holdings is an authorised Vodacom Business partner. Vodacom, M-Pesa and related marks are trademarks of Vodacom Group.
            </p>
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-white/70">
              <a href="/privacy" className="transition-colors hover:text-white">Privacy</a>
              <a href="/terms" className="transition-colors hover:text-white">Terms</a>
              <a href="/faq" className="transition-colors hover:text-white">FAQ</a>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[12px] text-white/70">Official Partner of</span>
            <span className="rounded-full border border-[#E60000]/60 bg-white p-1">
              <Image
                src="/assets/img/vodacom-logo.png"
                alt="Vodacom Business"
                width={120}
                height={36}
                className="h-8 w-auto opacity-100"
              />
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
