"use client"

import { useEffect, useRef, useState } from "react"
import { Phone, Mail, MapPin, Clock, Send, ExternalLink } from "lucide-react"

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

export default function ContactSection() {
  const { ref, isVisible } = useInView()

  return (
    <section id="contact" className="relative py-24 bg-secondary/30" ref={ref}>
      <div className="mx-auto max-w-7xl px-6">
        {/* Header */}
        <div className={`mb-16 text-center transition-all duration-700 ${isVisible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'}`}>
          <p className="text-sm uppercase tracking-widest text-primary mb-2">Get in Touch</p>
          <h2 className="text-3xl font-bold text-foreground md:text-5xl mb-4">
            Let Us <span className="text-accent">Call You</span> Back
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            Leave your details and we will get in touch with you as soon as possible
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          {/* Contact info cards */}
          <div className={`lg:col-span-2 space-y-4 transition-all duration-700 ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-12 opacity-0'}`}>
            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-lg font-bold text-foreground mb-6">Contact Information</h3>

              <div className="space-y-5">
                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-accent/20">
                    <Phone className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Phone</p>
                    <p className="text-foreground font-medium">+255 655 210 316</p>
                    <p className="text-foreground font-medium">+255 759 210 314</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/20">
                    <Mail className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Email</p>
                    <p className="text-foreground font-medium">support@memaholdings.com</p>
                    <p className="text-foreground font-medium">info@mema.co.tz</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-accent/20">
                    <MapPin className="h-5 w-5 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Address</p>
                    <p className="text-foreground font-medium">2nd Floor Wing B, Victoria House</p>
                    <p className="text-muted-foreground text-sm">New Bagamoyo Rd, Dar es Salaam, Tanzania</p>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/20">
                    <Clock className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Business Hours</p>
                    <p className="text-foreground font-medium">Mon - Fri: 8:00 AM - 4:00 PM</p>
                    <p className="text-muted-foreground text-sm">Closed on weekends & public holidays</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Office location card */}
            <div className="glass-card rounded-2xl p-6">
              <h4 className="font-bold text-foreground mb-2">MEMA Holdings Limited</h4>
              <p className="text-sm text-muted-foreground mb-4">2nd Floor Wing B, Victoria House, New Bagamoyo Rd, Dar es Salaam</p>
              <a
                href="https://maps.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
              >
                View on Google Maps <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Contact form */}
          <div className={`lg:col-span-3 transition-all duration-700 delay-200 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'}`}>
            <div className="glass-card rounded-2xl p-8">
              <h3 className="text-lg font-bold text-foreground mb-6">Request a Callback</h3>

              <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-muted-foreground mb-2">
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Your full name"
                      className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-muted-foreground mb-2">
                      Phone Number
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      placeholder="+255 XXX XXX XXX"
                      className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-muted-foreground mb-2">
                      Email Address
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                  <div>
                    <label htmlFor="location" className="block text-sm font-medium text-muted-foreground mb-2">
                      Location
                    </label>
                    <input
                      id="location"
                      type="text"
                      placeholder="Your city/area"
                      className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="interest" className="block text-sm font-medium text-muted-foreground mb-2">
                    I am interested in
                  </label>
                  <select
                    id="interest"
                    className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    defaultValue=""
                  >
                    <option value="" disabled>Select a service</option>
                    <option value="fwa">FWA - 4G/5G Router & Plans</option>
                    <option value="lipa">Lipa Kwa Simu - Mobile Payments</option>
                    <option value="m2m">M2M Solutions - SME Combo</option>
                    <option value="mkulima">M-Kulima - Agri Finance</option>
                    <option value="agri">Agri-Business - Commodities</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-muted-foreground mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    rows={4}
                    placeholder="Tell us about your needs..."
                    className="w-full rounded-lg bg-secondary px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-sm font-semibold text-primary-foreground uppercase tracking-wider transition-all hover:opacity-90 hover:scale-[1.01]"
                >
                  <Send className="h-4 w-4" />
                  Call Me Back
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
