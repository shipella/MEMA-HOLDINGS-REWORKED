"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Star } from "lucide-react"

const packages = [
  { name: "4G Basic (MiFi)", type: "4G", speed: "5", price: "50,000", bonus: "30GB volume bonus", popular: false },
  { name: "4G Special (ZNZ)", type: "4G", speed: "10", price: "70,000", bonus: "Unlimited data", popular: false },
  { name: "4G Premium", type: "4G", speed: "20", price: "115,000", bonus: "Unlimited data", popular: false },
  { name: "5G Basic", type: "5G", speed: "30", price: "120,000", bonus: "Unlimited data", popular: true },
  { name: "5G Standard", type: "5G", speed: "50", price: "150,000", bonus: "Unlimited data", popular: false },
  { name: "5G Premium", type: "5G", speed: "100", price: "250,000", bonus: "Unlimited data", popular: false },
  { name: "5G Pro", type: "5G", speed: "200", price: "400,000", bonus: "Unlimited data", popular: false },
  { name: "5G Ultimate", type: "5G", speed: "350", price: "600,000", bonus: "Unlimited data", popular: false },
]

function useInView(threshold = 0.1) {
  const ref = useRef<HTMLDivElement>(null)
  const [isVisible, setIsVisible] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setIsVisible(true) },
      { threshold }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [threshold])
  return { ref, isVisible }
}

export default function PackagesSection() {
  const { ref, isVisible } = useInView()

  return (
    <section id="packages" className="relative py-24 bg-secondary/30" ref={ref}>
      <div className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: 'radial-gradient(#e60000 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />

      <div className="mx-auto max-w-7xl px-6 relative">
        {/* Header */}
        <div className={`mb-16 text-center transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <p className="text-sm uppercase tracking-widest text-accent mb-2">Unlimited Plans</p>
          <h2 className="text-3xl font-bold text-foreground md:text-5xl mb-4">
            Choose Your <span className="text-accent">Package</span>
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            Pre-paid unlimited plans with free device on 24-month contract. Play games, watch TV with super speed internet at affordable prices.
          </p>
        </div>

        {/* Packages grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {packages.map((pkg, i) => (
            <div
              key={pkg.name}
              className={`group relative rounded-2xl transition-all duration-700 hover:scale-[1.03] ${
                pkg.popular
                  ? 'border-2 border-[#e60000]/40 bg-[#e60000]/[0.03] shadow-lg shadow-[#e60000]/10'
                  : 'glass-card'
              } ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'}`}
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              {pkg.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                  <span className="flex items-center gap-1 rounded-full bg-[#e60000] px-4 py-1 text-xs font-bold text-white uppercase tracking-wider">
                    <Star className="h-3 w-3" /> Popular
                  </span>
                </div>
              )}

              <div className="p-6">
                {/* Type badge */}
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider mb-4 ${
                  pkg.type === '5G' ? 'bg-[#e60000]/10 text-[#e60000]' : 'bg-secondary text-foreground'
                }`}>
                  {pkg.type}
                </span>

                <h3 className="text-lg font-bold text-foreground mb-1">{pkg.name}</h3>
                <p className="text-sm text-muted-foreground mb-4">Up to {pkg.speed} Mbps</p>

                {/* Price */}
                <div className="mb-6">
                  <span className="text-3xl font-bold text-foreground">{pkg.price}</span>
                  <span className="text-sm text-muted-foreground"> TZS/month</span>
                </div>

                {/* Features */}
                <ul className="mb-6 space-y-2">
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-[#e60000] flex-shrink-0" />
                    {pkg.bonus}
                  </li>
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-[#e60000] flex-shrink-0" />
                    24/7 support
                  </li>
                  <li className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Check className="h-4 w-4 text-[#e60000] flex-shrink-0" />
                    24 month contract free device
                  </li>
                </ul>

                {/* CTA */}
                <a
                  href="#contact"
                  className={`block w-full rounded-full py-3 text-center text-sm font-semibold uppercase tracking-wider transition-all duration-300 ${
                    pkg.popular
                      ? 'bg-[#e60000] text-white hover:bg-[#cc0000]'
                      : 'border border-border text-foreground hover:bg-[#e60000] hover:text-white hover:border-[#e60000]'
                  }`}
                >
                  Select Package
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
