"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Smartphone, MessageSquare, Package, Sprout, ArrowRight } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"

const services = [
  {
    icon: Smartphone,
    title: "Lipa Kwa Simu",
    subtitle: "Mobile Payment Solution",
    description:
      "Affordable E-money solution to receive payments from customers via mobile money platforms like M-Pesa. Allows customers to send money directly to a merchant's mobile Till number. Setup takes only 24 hours with free registration.",
    features: ["Free Registration", "24hr Setup", "M-Pesa Integration", "Business Till Number"],
    accent: "#e60000",
  },
  {
    icon: MessageSquare,
    title: "M2M Solutions",
    subtitle: "SME Combo Bundles",
    description:
      "Comprehensive SME combo bundled packages that include voice, data, and SMS. Perfect solution for small businesses and corporate clients to manage communications efficiently.",
    features: ["Bulk SMS", "Voice Packages", "Data Bundles", "Custom Pricing"],
    accent: "#e60000",
  },
  {
    icon: Sprout,
    title: "M-Kulima",
    subtitle: "Agri Money Solution",
    description:
      "Empowering Tanzanian farmers with digital financial services through the Vodacom M-Kulima platform. Digital solutions for agricultural financing, payments, and market access.",
    features: ["Farm Financing", "Digital Payments", "Market Access", "Vodacom Powered"],
    accent: "#a2c523",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/m-kulima%20logo-gXXLl637CZG4ISac4x5dt4i41zJT7b.png",
  },
  {
    icon: Package,
    title: "Master Airtime",
    subtitle: "Airtime Distribution",
    description:
      "Manage airtime distribution and SME packages for your business. Comprehensive solution for corporate airtime management and distribution networks.",
    features: ["Bulk Distribution", "Real-time Reports", "Multi-network", "24/7 Access"],
    accent: "#e60000",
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

export default function ServicesPage() {
  const { ref, isVisible } = useInView()

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      
      <div className="pt-24 pb-12">
        <div className="mx-auto max-w-7xl px-6">
          <Link 
            href="/" 
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>

          <div className={`mb-16 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
            <p className="text-sm uppercase tracking-widest text-accent mb-2">Vodacom Partnership</p>
            <h1 className="text-4xl font-bold text-foreground md:text-5xl mb-4">
              Business <span className="text-primary">Solutions</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl leading-relaxed">
              Comprehensive digital solutions for businesses in Tanzania, powered by our strategic partnership with Vodacom.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {services.map((service, i) => (
              <div
                key={service.title}
                className={`group relative rounded-2xl glass-card p-8 transition-all duration-700 hover:scale-[1.02] ${
                  isVisible ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
                }`}
                style={{ transitionDelay: `${i * 120}ms` }}
              >
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <div
                      className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl"
                      style={{ backgroundColor: `${service.accent}20` }}
                    >
                      <service.icon className="h-6 w-6" style={{ color: service.accent }} />
                    </div>
                    <h3 className="text-2xl font-bold text-foreground">{service.title}</h3>
                    <p className="text-sm uppercase tracking-wider" style={{ color: service.accent }}>
                      {service.subtitle}
                    </p>
                  </div>
                  {service.image && (
                    <Image
                      src={service.image}
                      alt={service.title}
                      width={80}
                      height={80}
                      className="h-16 w-16 object-contain"
                    />
                  )}
                </div>

                <p className="text-muted-foreground leading-relaxed mb-6">{service.description}</p>

                <div className="flex flex-wrap gap-2 mb-6">
                  {service.features.map((f) => (
                    <span
                      key={f}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium"
                      style={{
                        backgroundColor: `${service.accent}15`,
                        color: service.accent,
                      }}
                    >
                      {f}
                    </span>
                  ))}
                </div>

                <a
                  href="/contact"
                  className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider transition-all duration-300 group-hover:gap-3"
                  style={{ color: service.accent }}
                >
                  Contact Us <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
