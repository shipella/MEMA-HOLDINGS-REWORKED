"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Globe, Leaf, TrendingUp, Award, ArrowRight } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"

const products = [
  {
    category: "Grains & Cereals",
    items: "Maize, Sorghum, Millet & Rice",
    icon: "01",
    image: "/images/agri-grains.jpg",
  },
  {
    category: "Oilseeds",
    items: "Sunflower, Sesame, Soyabean & Peanuts/All nuts",
    icon: "02",
    image: "/images/agri-oilseeds.jpg",
  },
  {
    category: "Pulses",
    items: "Pigeon Peas, Green Grams & Chick Peas",
    icon: "03",
    image: "/images/agri-pulses.jpg",
  },
  {
    category: "Spices",
    items: "Cloves, Cardamom, Onions, Coriander & Black Pepper",
    icon: "04",
    image: "/images/agri-spices.jpg",
  },
  {
    category: "Beans",
    items: "Yellow, Rose Coco, Sugar, Red Kidney, White & Black",
    icon: "05",
    image: "/images/agri-beans.jpg",
  },
  {
    category: "4Cs",
    items: "Coffee, Cocoa, Cashew Nuts & Coconut",
    icon: "06",
    image: "/images/agri-4cs.jpg",
  },
]

const stats = [
  { icon: Globe, value: "Global", label: "Market Reach" },
  { icon: Leaf, value: "6+", label: "Product Categories" },
  { icon: TrendingUp, value: "Since 2014", label: "Established" },
  { icon: Award, value: "Premium", label: "Quality Grade" },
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

export default function AgriBusinessPage() {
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

          <div className="flex flex-col lg:flex-row items-start gap-12 mb-20">
            <div className={`flex-1 transition-all duration-700 ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-12 opacity-0'}`}>
              <p className="text-sm uppercase tracking-widest text-primary mb-2">MEMA Agri-Business</p>
              <h1 className="text-4xl font-bold text-foreground md:text-5xl mb-6">
                Premium Agricultural <span className="text-primary">Commodities</span>
              </h1>
              <p className="text-muted-foreground text-lg leading-relaxed mb-6">
                Step into our abundant assortment of premium agricultural products, cultivated with meticulous care to deliver the finest flavors and nutritional richness to your table. Our diverse selection features a harmonious blend of grains, cereals, pulses, spices, oilseeds, beans, and exotic coffee varieties.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-8">
                MEMA excels in the post-harvest end of the Agri Value chain with a focus in aggregating, handling (cleaning, drying, sorting, grading, polishing), and trading of a wide variety of food crops. We operate in all major crop producing regions in Tanzania with extended outreach in Malawi, Zambia and Mozambique.
              </p>

              <div className="grid grid-cols-2 gap-4">
                {stats.map((stat) => (
                  <div key={stat.label} className="glass-card rounded-xl p-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
                      <stat.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="text-lg font-bold text-foreground">{stat.value}</p>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`flex-1 transition-all duration-700 delay-200 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'}`}>
              <div className="relative rounded-2xl overflow-hidden">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20AGRI%20PAGE%201-7K1f1ertq5fnjTtJHwYQjP0YQYGf9z.jpeg"
                  alt="MEMA Agri-Business Products"
                  width={600}
                  height={400}
                  className="w-full h-auto rounded-2xl"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-foreground font-semibold text-lg">{"\"Healthy is Our Wealthy\""}</p>
                  <p className="text-foreground/80 text-sm">From farm to global markets</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mb-16">
            <h3 className={`text-2xl font-bold text-foreground mb-8 transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'}`}>
              Our Product Categories
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product, i) => (
                <div
                  key={product.category}
                  className={`group glass-card rounded-2xl overflow-hidden transition-all duration-700 hover:scale-[1.02] hover:border-primary/30 ${
                    isVisible ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'
                  }`}
                  style={{ transitionDelay: `${300 + i * 100}ms` }}
                >
                  <div className="relative h-48 w-full overflow-hidden">
                    <Image
                      src={product.image}
                      alt={product.category}
                      fill
                      className="object-cover transition-transform duration-500 group-hover:scale-110"
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <span className="absolute top-3 left-3 text-2xl font-bold text-white/30">{product.icon}</span>
                    <ArrowRight className="absolute top-3 right-3 h-5 w-5 text-white opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-1" />
                  </div>
                  <div className="p-5">
                    <h4 className="text-lg font-bold text-foreground mb-2">{product.category}</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">{product.items}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`rounded-2xl overflow-hidden glass-card transition-all duration-700 delay-500 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-12 opacity-0'}`}>
            <div className="flex flex-col lg:flex-row">
              <div className="flex-1 relative h-64 lg:h-auto">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20AGRI%20PAGE%202-PsTputLz3cULC6kZ00KAL1By0kS2Xm.jpeg"
                  alt="MEMA Holdings Contact & Global Reach"
                  fill
                  className="object-cover"
                  sizes="50vw"
                />
              </div>
              <div className="flex-1 p-8 lg:p-12 flex flex-col justify-center">
                <h3 className="text-2xl font-bold text-foreground mb-4">Global Reach</h3>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  We operate on a global scale, exporting our products worldwide through the MEMA trading business model. We gather and source goods from our contracted farmers, ensuring a seamless process from collection to delivery. Our commitment extends to serving clients locally and internationally, transcending borders to provide our products globally.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  We serve both the local and cross border markets meeting clients demand with traceability being at the forefront. We grew up from a small crop aggregation company in 2014 to the current well established commodities house.
                </p>
                <a
                  href="/contact"
                  className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-primary transition-all duration-300 hover:gap-3"
                >
                  Get in Touch <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
