"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Wifi, ArrowRight } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"

const routers = [
  {
    name: "Vodacom GL738",
    type: "4G",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/GL738-V7qMziWonIyY3pXce3vJOHw6MHc8ts.jpeg",
    price: "105,000",
    specs: ["4G Router", "32 Users", "Up to 150 Mbps"],
    badge: "Budget Friendly",
  },
  {
    name: "ZTE K12",
    type: "4G+",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ZTE%20K12-RGW8cMukZeid9iGdulw6sgiIlujx0g.jpeg",
    price: "135,000",
    specs: ["Universal 4G+ CPE", "WiFi 6 Technology", "Up to 150 Mbps", "32 Users", "Portable design"],
    badge: "Popular",
  },
  {
    name: "ATEL LD 571",
    type: "5G",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ATEL%20LD%20571-CTZZ73CxVWDjJgp9FedFZvo5LeT6Bx.jpeg",
    price: "343,000",
    specs: ["5G Network", "High speed", "Dual Band", "32 Users", "WiFi 6"],
    badge: "Best Value",
  },
  {
    name: "Nokia 5G FastMile",
    type: "5G",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/NOKIA%205G%20FASTMILE-omxGxmFW46ojCme0NLKxs0LImjqZOh.jpeg",
    price: "450,000",
    specs: ["5G Router", "Touch screen", "Up to 600 Mbps", "256 Users", "Universal"],
    badge: "Premium",
  },
  {
    name: "ZTE MC888",
    type: "5G",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ZTE%20MC888-xAwZOA57fcDv2sZEATxmvcWOWGbq5i.jpeg",
    price: "550,000",
    specs: ["5G Router", "High speed", "Up to 3,600 Mbps", "64 Users", "WiFi 6"],
    badge: "Flagship",
  },
  {
    name: "Cudy LT500",
    type: "4G",
    image: "/images/CUDY LT500.jpeg",
    price: "120,000",
    specs: ["4G LTE", "Dual Band", "Up to 300 Mbps", "40 Users"],
    badge: "Best Seller",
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

export default function ProductsPage() {
  const { ref: sectionRef, isVisible } = useInView()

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

          <div className={`mb-16 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`} ref={sectionRef}>
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/vodacom-logo-QiUwqdFA9Ir1tG1GledDYMWvVQIRmI.png"
                alt="Vodacom"
                width={140}
                height={42}
                className="h-10 w-auto"
              />
              <span className="text-xs text-muted-foreground uppercase tracking-widest">Partnership</span>
            </div>
            <h1 className="text-4xl font-bold text-foreground md:text-5xl mb-4">
              FWA <span className="text-accent">Routers</span>
            </h1>
            <p className="text-muted-foreground text-lg leading-relaxed max-w-2xl">
              Fixed Wireless Access routers with unlimited plans. Choose from our range of premium 4G and 5G devices with contract post-paid packages.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {routers.map((router, index) => (
              <div
                key={router.name}
                className={`group relative overflow-hidden rounded-2xl glass-card-red transition-all duration-700 hover:scale-[1.02] ${
                  isVisible ? 'translate-y-0 opacity-100' : 'translate-y-16 opacity-0'
                }`}
                style={{ transitionDelay: `${index * 100}ms` }}
              >
                <div className="absolute top-4 right-4 z-10">
                  <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground uppercase tracking-wider">
                    {router.badge}
                  </span>
                </div>

                <div className="absolute top-4 left-4 z-10">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                    router.type === '5G' || router.type === '4G+' 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-secondary text-foreground'
                  }`}>
                    {router.type}
                  </span>
                </div>

                <div className="relative h-64 w-full overflow-hidden bg-secondary/50">
                  <Image
                    src={router.image}
                    alt={router.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-bold text-foreground mb-3">{router.name}</h3>

                  <div className="mb-4 flex flex-wrap gap-2">
                    {router.specs.map((spec) => (
                      <span
                        key={spec}
                        className="rounded-lg bg-secondary px-2.5 py-1 text-xs text-muted-foreground"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">Price</p>
                      <p className="text-2xl font-bold text-accent">
                        Tsh. {router.price}
                      </p>
                    </div>
                    <Link
                      href="/packages"
                      className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground uppercase tracking-wider transition-all hover:scale-105 flex items-center gap-1"
                    >
                      View Plans <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
