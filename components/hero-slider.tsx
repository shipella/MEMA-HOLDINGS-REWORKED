"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Wifi, Smartphone, Leaf, TrendingUp } from "lucide-react"

const slides = [
  {
    id: 1,
    tag: "Vodacom Partnership",
    title: "Lightning-Fast 5G Connectivity",
    subtitle: "Experience unlimited internet for your home & business with Vodacom Tanzania",
    cta: "Explore Routers",
    ctaLink: "#products",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/hi-vodacom-x25-max.png-dzPW9SZ88QMIb31fShzeCtWbtO5vYr.webp",
    accent: "#e60000",
    icon: Wifi,
    stats: [
      { label: "Speed", value: "350 Mbps" },
      { label: "Coverage", value: "Nationwide" },
      { label: "Support", value: "24/7" },
    ],
  },
  {
    id: 2,
    tag: "Fixed Wireless Access",
    title: "4G & 5G Routers",
    subtitle: "Premium routers with unlimited plans. Contract post-paid packages starting from Tsh. 50,000/month",
    cta: "View Packages",
    ctaLink: "#packages",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ZTE%20MC888-xAwZOA57fcDv2sZEATxmvcWOWGbq5i.jpeg",
    accent: "#e60000",
    icon: Wifi,
    stats: [
      { label: "4G Plans", value: "From 50K" },
      { label: "5G Plans", value: "From 120K" },
      { label: "Devices", value: "6+ Models" },
    ],
  },
  {
    id: 3,
    tag: "Lipa Kwa Simu",
    title: "Mobile Payment Solutions",
    subtitle: "Seamless E-money solution for businesses in Tanzania. Receive payments via M-Pesa in just 24hrs",
    cta: "Get Started",
    ctaLink: "#services",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/m-kulima%20logo-gXXLl637CZG4ISac4x5dt4i41zJT7b.png",
    accent: "#e60000",
    icon: Smartphone,
    stats: [
      { label: "Setup", value: "24 Hours" },
      { label: "Cost", value: "Free" },
      { label: "Platform", value: "M-Pesa" },
    ],
  },
  {
    id: 4,
    tag: "MEMA Agri-Business",
    title: "Premium Agricultural Commodities",
    subtitle: "From farm to global markets. Grains, cereals, spices, beans, oilseeds, and the 4Cs - cultivated with care",
    cta: "Discover Products",
    ctaLink: "#agri",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/MEMA%20AGRI%20PAGE%201-7K1f1ertq5fnjTtJHwYQjP0YQYGf9z.jpeg",
    accent: "#a2c523",
    icon: Leaf,
    stats: [
      { label: "Products", value: "6 Categories" },
      { label: "Reach", value: "Global" },
      { label: "Since", value: "2014" },
    ],
  },
  {
    id: 5,
    tag: "M-Kulima",
    title: "Agri Money Solution",
    subtitle: "Empowering Tanzanian farmers with digital financial services through Vodacom M-Kulima platform",
    cta: "Learn More",
    ctaLink: "#services",
    image: "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/m-kulima%20logo-gXXLl637CZG4ISac4x5dt4i41zJT7b.png",
    accent: "#a2c523",
    icon: TrendingUp,
    stats: [
      { label: "Farmers", value: "Thousands" },
      { label: "Services", value: "Financial" },
      { label: "Partner", value: "Vodacom" },
    ],
  },
]

export default function HeroSlider() {
  const [current, setCurrent] = useState(0)
  const [isAnimating, setIsAnimating] = useState(false)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const containerRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  const goToSlide = useCallback(
    (index: number) => {
      if (isAnimating) return
      setIsAnimating(true)
      setCurrent(index)
      setTimeout(() => setIsAnimating(false), 800)
    },
    [isAnimating]
  )

  const nextSlide = useCallback(() => {
    goToSlide((current + 1) % slides.length)
  }, [current, goToSlide])

  const prevSlide = useCallback(() => {
    goToSlide((current - 1 + slides.length) % slides.length)
  }, [current, goToSlide])

  useEffect(() => {
    timerRef.current = setInterval(nextSlide, 6000)
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [nextSlide])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    setMousePos({ x, y })
  }, [])

  const slide = slides[current]

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative h-screen w-full overflow-hidden"
      id="home"
    >
      {/* Background layer with parallax */}
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{
          transform: `translate(${mousePos.x * -20}px, ${mousePos.y * -20}px) scale(1.1)`,
        }}
      >
        <div className="absolute inset-0 bg-background" />
        {/* Animated grid lines */}
        <div className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(${slide.accent}40 1px, transparent 1px), linear-gradient(90deg, ${slide.accent}40 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>

      {/* Floating accent circles */}
      <div
        className="absolute top-1/4 -left-32 h-64 w-64 rounded-full opacity-20 blur-3xl transition-all duration-1000"
        style={{
          backgroundColor: slide.accent,
          transform: `translate(${mousePos.x * 40}px, ${mousePos.y * 40}px)`,
        }}
      />
      <div
        className="absolute -right-32 bottom-1/4 h-96 w-96 rounded-full opacity-10 blur-3xl transition-all duration-1000"
        style={{
          backgroundColor: slide.accent,
          transform: `translate(${mousePos.x * -30}px, ${mousePos.y * -30}px)`,
        }}
      />

      {/* Main content */}
      <div className="relative z-10 flex h-full items-center">
        <div className="mx-auto flex w-full max-w-7xl items-center gap-8 px-6 lg:gap-16">
          {/* Left side - Text content */}
          <div className="flex-1 space-y-6">
            {/* Tag */}
            <div
              key={`tag-${current}`}
              className="animate-slide-up inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium tracking-wider uppercase"
              style={{
                borderColor: `${slide.accent}40`,
                color: slide.accent,
                animationDelay: '0.1s',
                opacity: 0,
              }}
            >
              <slide.icon className="h-4 w-4" />
              {slide.tag}
            </div>

            {/* Title */}
            <h1
              key={`title-${current}`}
              className="animate-slide-up text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl lg:text-7xl"
              style={{ animationDelay: '0.2s', opacity: 0 }}
            >
              {slide.title.split(' ').map((word, i) => (
                <span key={i}>
                  {i === slide.title.split(' ').length - 1 ? (
                    <span style={{ color: slide.accent }}>{word}</span>
                  ) : (
                    word
                  )}{' '}
                </span>
              ))}
            </h1>

            {/* Subtitle */}
            <p
              key={`sub-${current}`}
              className="animate-slide-up max-w-lg text-lg leading-relaxed text-muted-foreground md:text-xl"
              style={{ animationDelay: '0.35s', opacity: 0 }}
            >
              {slide.subtitle}
            </p>

            {/* Stats */}
            <div
              key={`stats-${current}`}
              className="animate-slide-up flex gap-8 pt-2"
              style={{ animationDelay: '0.45s', opacity: 0 }}
            >
              {slide.stats.map((stat, i) => (
                <div key={i} className="space-y-1">
                  <p className="text-2xl font-bold" style={{ color: slide.accent }}>
                    {stat.value}
                  </p>
                  <p className="text-sm text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                </div>
              ))}
            </div>

            {/* CTA */}
            <div
              key={`cta-${current}`}
              className="animate-slide-up flex items-center gap-4 pt-4"
              style={{ animationDelay: '0.55s', opacity: 0 }}
            >
              <a
                href={slide.ctaLink}
                className="inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-semibold uppercase tracking-wider transition-all duration-300 hover:scale-105"
                style={{
                  backgroundColor: slide.accent,
                  color: '#ffffff',
                }}
              >
                {slide.cta}
                <ChevronRight className="h-4 w-4" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-full border px-8 py-4 text-sm font-semibold uppercase tracking-wider text-foreground transition-all duration-300 hover:bg-foreground/5"
                style={{ borderColor: `${slide.accent}40` }}
              >
                Contact Sales
              </a>
            </div>
          </div>

          {/* Right side - Product image with parallax */}
          <div className="hidden flex-1 items-center justify-center lg:flex">
            <div
              className="relative"
              style={{
                transform: `translate(${mousePos.x * 25}px, ${mousePos.y * 25}px)`,
                transition: 'transform 0.3s ease-out',
              }}
            >
              {/* Glow ring behind product */}
              <div
                className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
                style={{ backgroundColor: slide.accent }}
              />
              {/* Rotating accent ring */}
              <div
                className="absolute left-1/2 top-1/2 h-[450px] w-[450px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 opacity-20"
                style={{
                  borderColor: slide.accent,
                  animation: 'spin 20s linear infinite',
                  borderStyle: 'dashed',
                }}
              />
              {/* Product image */}
              <div
                key={`img-${current}`}
                className="animate-scale-in relative h-[500px] w-[500px]"
                style={{ opacity: 0, animationDelay: '0.3s' }}
              >
                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill
                  className="object-contain drop-shadow-2xl"
                  sizes="500px"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom navigation */}
      <div className="absolute bottom-8 left-0 right-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
          {/* Slide indicators */}
          <div className="flex items-center gap-3">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => goToSlide(i)}
                className="group relative flex items-center gap-2"
                aria-label={`Go to slide ${i + 1}`}
              >
                <div
                  className="h-1 rounded-full transition-all duration-500"
                  style={{
                    width: i === current ? '48px' : '16px',
                    backgroundColor: i === current ? slide.accent : '#333',
                  }}
                />
                {i === current && (
                  <span className="text-xs text-muted-foreground font-medium">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Navigation arrows */}
          <div className="flex items-center gap-3">
            <button
              onClick={prevSlide}
              className="flex h-12 w-12 items-center justify-center rounded-full border border-border/50 text-muted-foreground transition-all duration-300 hover:border-foreground hover:text-foreground"
              aria-label="Previous slide"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={nextSlide}
              className="flex h-12 w-12 items-center justify-center rounded-full text-foreground transition-all duration-300 hover:scale-105"
              style={{ backgroundColor: slide.accent, color: '#fff' }}
              aria-label="Next slide"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 hidden md:block">
        <div className="flex flex-col items-center gap-2 opacity-40">
          <div className="h-8 w-[1px] animate-pulse" style={{ backgroundColor: slide.accent }} />
        </div>
      </div>
    </section>
  )
}
