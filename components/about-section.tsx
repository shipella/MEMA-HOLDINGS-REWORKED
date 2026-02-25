"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { Zap, Shield, Clock, HeadphonesIcon, Wifi, Leaf } from "lucide-react"

const reasons = [
  {
    icon: Zap,
    title: "Super Fast Speed",
    desc: "Experience lightning-fast internet speeds with our 5G technology, up to 3,600 Mbps",
  },
  {
    icon: Shield,
    title: "Affordable Pricing",
    desc: "We offer value for your money with competitive pricing on all packages and devices",
  },
  {
    icon: Clock,
    title: "Reliable Service",
    desc: "Consistent and dependable internet connection backed by Vodacom's nationwide network",
  },
  {
    icon: HeadphonesIcon,
    title: "24/7 Support",
    desc: "Our dedicated team is always ready to assist you with any technical or billing questions",
  },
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

export default function AboutSection() {
  const { ref, isVisible } = useInView()

  return (
    <section id="about" className="relative py-24" ref={ref}>
      <div className="mx-auto max-w-7xl px-6">
        {/* About */}
        <div className="flex flex-col lg:flex-row items-center gap-16 mb-24">
          <div className={`flex-1 transition-all duration-700 ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-12 opacity-0'}`}>
            <p className="text-sm uppercase tracking-widest text-primary mb-2">About Us</p>
            <h2 className="text-3xl font-bold text-foreground md:text-5xl mb-6">
              MEMA <span className="text-primary">Holdings</span> Limited
            </h2>
            <p className="text-xl text-muted-foreground mb-4 font-medium">
              A Multi-Product Company Based in Tanzania
            </p>
            <p className="text-muted-foreground leading-relaxed mb-6">
              MEMA Holdings Limited is a dynamic multi-product company operating across two major sectors: Telecommunications (through our strategic partnership with Vodacom Tanzania) and Agri-Business (through our direct agricultural commodity trading operations).
            </p>
            <p className="text-muted-foreground leading-relaxed mb-8">
              A platform where farmers get the best price for their produce and clients get the best organic & dependable supply chain for food. Located at 2nd Floor Wing B, Victoria House, New Bagamoyo Rd, Dar es Salaam, Tanzania.
            </p>

            {/* Division badges */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="glass-card-red rounded-xl p-4 flex items-center gap-3 flex-1">
                <Wifi className="h-8 w-8 text-accent" />
                <div>
                  <p className="font-bold text-foreground">Vodacom Partnership</p>
                  <p className="text-xs text-muted-foreground">FWA, Lipa Kwa Simu, M2M, M-Kulima</p>
                </div>
              </div>
              <div className="glass-card rounded-xl p-4 flex items-center gap-3 flex-1" style={{ borderColor: 'rgba(162,197,35,0.2)' }}>
                <Leaf className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-bold text-foreground">MEMA Agri-Business</p>
                  <p className="text-xs text-muted-foreground">Grains, Spices, Beans, 4Cs & More</p>
                </div>
              </div>
            </div>
          </div>

          {/* Logos */}
          <div className={`flex-shrink-0 transition-all duration-700 delay-200 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'}`}>
            <div className="relative">
              <div className="absolute inset-0 rounded-3xl bg-primary/5 blur-3xl" />
              <div className="relative flex flex-col items-center gap-6 rounded-3xl glass-card p-12">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20LOGO-GFtjxcuDxQVwf6L9kK3L4s0ot9Sp77.png"
                  alt="MEMA Holdings Logo"
                  width={200}
                  height={200}
                  className="h-32 w-auto"
                />
                <div className="h-px w-full bg-border" />
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
                  alt="Vodacom Business"
                  width={200}
                  height={60}
                  className="h-14 w-auto"
                />
                <p className="text-xs text-muted-foreground uppercase tracking-widest">Official Partner</p>
              </div>
            </div>
          </div>
        </div>

        {/* Why Choose Us */}
        <div>
          <div className={`text-center mb-12 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
            <h3 className="text-3xl font-bold text-foreground md:text-4xl">
              Why Choose <span className="text-accent">MEMA</span>
            </h3>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {reasons.map((reason, i) => (
              <div
                key={reason.title}
                className={`text-center glass-card rounded-2xl p-8 transition-all duration-700 hover:scale-105 ${
                  isVisible ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
                }`}
                style={{ transitionDelay: `${400 + i * 100}ms` }}
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-accent/20">
                  <reason.icon className="h-7 w-7 text-accent" />
                </div>
                <h4 className="text-lg font-bold text-foreground mb-2">{reason.title}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">{reason.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
