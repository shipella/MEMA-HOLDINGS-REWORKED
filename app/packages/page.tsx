"use client"

import { useState, useEffect, useRef } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, ShoppingCart, X, Plus, Minus, Trash2, Check, Send, Wifi, Zap, MessageSquare, Sparkles } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { toast } from "sonner"

interface Package {
  id: number
  name: string
  description: string
  price: number
  speed?: string
  data?: string
  validity?: string
  productType: string
  featured?: boolean
}

interface CartItem extends Package {
  quantity: number
}

const packages: Package[] = [
  {
    id: 1,
    name: "FTTX Fiber 10Mbps",
    description: "Unlimited high-speed fiber internet for home and small business",
    price: 99000,
    speed: "10 Mbps",
    data: "Unlimited",
    validity: "30 Days",
    productType: "FIBER",
    featured: true,
  },
  {
    id: 2,
    name: "FTTX Fiber 20Mbps",
    description: "Premium fiber internet with faster speeds for streaming and work",
    price: 149000,
    speed: "20 Mbps",
    data: "Unlimited",
    validity: "30 Days",
    productType: "FIBER",
    featured: true,
  },
  {
    id: 3,
    name: "FTTX Fiber 50Mbps",
    description: "Ultra-fast fiber for heavy usage and multiple devices",
    price: 249000,
    speed: "50 Mbps",
    data: "Unlimited",
    validity: "30 Days",
    productType: "FIBER",
  },
  {
    id: 4,
    name: "Dedicated 100Mbps",
    description: "Business-grade dedicated bandwidth with SLA",
    price: 499000,
    speed: "100 Mbps",
    data: "Dedicated",
    validity: "30 Days",
    productType: "DEDICATED",
  },
  {
    id: 5,
    name: "SME Bomba Basic",
    description: "Combo bundle for small businesses - Voice + Data + SMS",
    price: 55000,
    speed: "5 Mbps",
    data: "20GB",
    validity: "30 Days",
    productType: "SME_BOMBA",
  },
  {
    id: 6,
    name: "SME Bomba Plus",
    description: "Enhanced combo bundle with more data and voice minutes",
    price: 95000,
    speed: "10 Mbps",
    data: "50GB",
    validity: "30 Days",
    productType: "SME_BOMBA",
    featured: true,
  },
  {
    id: 7,
    name: "Master Airtime 100",
    description: "Bulk airtime for distribution or corporate use",
    price: 100000,
    data: "100,000 TSh airtime",
    validity: "90 Days",
    productType: "MASTER_AIRTIME",
  },
  {
    id: 8,
    name: "Master Airtime 500",
    description: "Large volume airtime for networks and resellers",
    price: 500000,
    data: "500,000 TSh airtime",
    validity: "180 Days",
    productType: "MASTER_AIRTIME",
    featured: true,
  },
  {
    id: 9,
    name: "Bulk SMS 1,000",
    description: "Send promotional and transactional SMS to your customers",
    price: 25000,
    data: "1,000 SMS",
    validity: "90 Days",
    productType: "BULK_SMS",
  },
  {
    id: 10,
    name: "Bulk SMS 5,000",
    description: "High-volume SMS package for marketing campaigns",
    price: 100000,
    data: "5,000 SMS",
    validity: "180 Days",
    productType: "BULK_SMS",
  },
  {
    id: 11,
    name: "FWA 4G Home",
    description: "Fixed Wireless Access for home with router included",
    price: 125000,
    speed: "Up to 150 Mbps",
    data: "Unlimited",
    validity: "30 Days",
    productType: "FWA",
  },
  {
    id: 12,
    name: "FWA 5G Premium",
    description: "Next-gen 5G internet with ultra-fast speeds",
    price: 350000,
    speed: "Up to 500 Mbps",
    data: "Unlimited",
    validity: "30 Days",
    productType: "FWA",
    featured: true,
  },
]

const productIcons: Record<string, React.ElementType> = {
  FIBER: Wifi,
  DEDICATED: Zap,
  SME_BOMBA: Sparkles,
  MASTER_AIRTIME: Zap,
  BULK_SMS: MessageSquare,
  FWA: Wifi,
}

const productColors: Record<string, string> = {
  FIBER: "from-blue-500 to-blue-600",
  DEDICATED: "from-purple-500 to-purple-600",
  SME_BOMBA: "from-green-500 to-green-600",
  MASTER_AIRTIME: "from-orange-500 to-orange-600",
  BULK_SMS: "from-pink-500 to-pink-600",
  FWA: "from-red-500 to-red-600",
}

export default function PackagesPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [filter, setFilter] = useState<string>("ALL")
  const [checkoutForm, setCheckoutForm] = useState({
    name: "",
    email: "",
    phone: "",
    notes: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const savedCart = localStorage.getItem("mema_cart")
    if (savedCart) {
      setCart(JSON.parse(savedCart))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem("mema_cart", JSON.stringify(cart))
  }, [cart])

  const addToCart = (pkg: Package) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === pkg.id)
      if (existing) {
        return prev.map((item) =>
          item.id === pkg.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      }
      return [...prev, { ...pkg, quantity: 1 }]
    })
    toast.success(`${pkg.name} added to cart!`, {
      description: "Review your cart and proceed to checkout",
      action: {
        label: "View Cart",
        onClick: () => setShowCart(true),
      },
    })
  }

  const removeFromCart = (id: number) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
    toast.info("Item removed from cart")
  }

  const updateQuantity = (id: number, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(1, item.quantity + delta)
          return { ...item, quantity: newQty }
        }
        return item
      })
    )
  }

  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0)

  const filteredPackages = filter === "ALL" 
    ? packages 
    : packages.filter((p) => p.productType === filter)

  const handleCheckout = async () => {
    if (!checkoutForm.name || !checkoutForm.email || !checkoutForm.phone) {
      toast.error("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)

    const orderDetails = cart
      .map((item) => `${item.name} x${item.quantity} = TSh ${(item.price * item.quantity).toLocaleString()}`)
      .join("\n")

    const emailBody = `
New Order from MEMA Website

Customer Details:
- Name: ${checkoutForm.name}
- Email: ${checkoutForm.email}
- Phone: ${checkoutForm.phone}
${checkoutForm.notes ? `- Notes: ${checkoutForm.notes}` : ""}

Order Details:
${orderDetails}

Total: TSh ${cartTotal.toLocaleString()}
    `.trim()

    const mailtoLink = `mailto:info@mema.co.tz?subject=New Order from ${encodeURIComponent(checkoutForm.name)}&body=${encodeURIComponent(emailBody)}`
    
    window.location.href = mailtoLink
    
    toast.success("Order created! Your email client has opened.")
    setCart([])
    localStorage.removeItem("mema_cart")
    setShowCheckout(false)
    setShowCart(false)
    setCheckoutForm({ name: "", email: "", phone: "", notes: "" })
    setIsSubmitting(false)
  }

  return (
    <main className="min-h-screen bg-background">
      <Navbar />
      
      <div className="pt-24 pb-12">
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex items-center justify-between mb-8">
            <Link 
              href="/" 
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>

            <button
              onClick={() => setShowCart(true)}
              className="relative flex items-center gap-2 px-4 py-2 bg-accent text-accent-foreground rounded-full font-medium hover:opacity-90 transition-all"
            >
              <ShoppingCart className="h-5 w-5" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 h-6 w-6 bg-primary text-primary-foreground rounded-full text-xs flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          <div className="mb-12">
            <h1 className="text-4xl font-bold text-foreground md:text-5xl mb-4">
              Our <span className="text-accent">Packages</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl">
              Choose from our range of internet, airtime, and SMS packages. 
              Add to cart and checkout to request an order.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 mb-8">
            {["ALL", "FIBER", "FWA", "SME_BOMBA", "MASTER_AIRTIME", "BULK_SMS", "DEDICATED"].map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  filter === type
                    ? "bg-accent text-accent-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                {type.replace("_", " ")}
              </button>
            ))}
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPackages.map((pkg) => {
              const Icon = productIcons[pkg.productType] || Sparkles
              const colorClass = productColors[pkg.productType] || "from-gray-500 to-gray-600"
              
              return (
                <div
                  key={pkg.id}
                  className={`relative group rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                    pkg.featured ? "ring-2 ring-accent" : ""
                  }`}
                >
                  {pkg.featured && (
                    <div className="absolute top-4 left-4 z-10">
                      <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground uppercase tracking-wider">
                        Featured
                      </span>
                    </div>
                  )}

                  <div className="bg-card border border-border">
                    <div className={`h-2 bg-gradient-to-r ${colorClass}`} />
                    
                    <div className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg bg-gradient-to-r ${colorClass}`}>
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">
                          {pkg.productType.replace("_", " ")}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-foreground mb-2">{pkg.name}</h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {pkg.description}
                      </p>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {pkg.speed && (
                          <span className="text-xs bg-secondary px-2 py-1 rounded">
                            {pkg.speed}
                          </span>
                        )}
                        {pkg.data && (
                          <span className="text-xs bg-secondary px-2 py-1 rounded">
                            {pkg.data}
                          </span>
                        )}
                        {pkg.validity && (
                          <span className="text-xs bg-secondary px-2 py-1 rounded">
                            {pkg.validity}
                          </span>
                        )}
                      </div>

                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Price</p>
                          <p className="text-2xl font-bold text-accent">
                            TSh {pkg.price.toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => addToCart(pkg)}
                          className="px-4 py-2 bg-accent text-accent-foreground rounded-full text-sm font-medium hover:opacity-90 transition-all flex items-center gap-1"
                        >
                          <Plus className="h-4 w-4" />
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {showCart && (
        <div className="fixed inset-0 z-50 flex items-end justify-end">
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowCart(false)}
          />
          <div className="relative w-full max-w-md h-full bg-background border-l border-border overflow-y-auto animate-in slide-in-from-right duration-300">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-foreground">Shopping Cart</h2>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-2 hover:bg-secondary rounded-full transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">Your cart is empty</p>
                  <button
                    onClick={() => setShowCart(false)}
                    className="mt-4 px-4 py-2 bg-accent text-accent-foreground rounded-full"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <>
                  <div className="space-y-4 mb-6">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="flex gap-4 p-4 bg-card border border-border rounded-xl"
                      >
                        <div className="flex-1">
                          <h3 className="font-medium text-foreground">{item.name}</h3>
                          <p className="text-sm text-accent font-bold">
                            TSh {item.price.toLocaleString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            className="p-1 hover:bg-secondary rounded"
                          >
                            <Minus className="h-4 w-4" />
                          </button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            className="p-1 hover:bg-secondary rounded"
                          >
                            <Plus className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="p-1 hover:bg-destructive/10 text-destructive rounded ml-2"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-border pt-4 mb-6">
                    <div className="flex items-center justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="text-accent">TSh {cartTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setShowCheckout(true)
                    }}
                    className="w-full py-3 bg-accent text-accent-foreground rounded-full font-medium hover:opacity-90 transition-all flex items-center justify-center gap-2"
                  >
                    <Send className="h-5 w-5" />
                    Proceed to Checkout
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {showCheckout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setShowCheckout(false)}
          />
          <div className="relative w-full max-w-lg bg-background border border-border rounded-2xl p-6 animate-in zoom-in-95 duration-300">
            <button
              onClick={() => setShowCheckout(false)}
              className="absolute top-4 right-4 p-2 hover:bg-secondary rounded-full transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="text-xl font-bold text-foreground mb-6">Checkout</h2>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={checkoutForm.name}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground"
                  placeholder="John Doe"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  value={checkoutForm.email}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground"
                  placeholder="john@example.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Phone *
                </label>
                <input
                  type="tel"
                  value={checkoutForm.phone}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, phone: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground"
                  placeholder="+255 700 000 000"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-foreground mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  value={checkoutForm.notes}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, notes: e.target.value })}
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground"
                  placeholder="Any special requirements..."
                  rows={3}
                />
              </div>
            </div>

            <div className="bg-secondary/50 rounded-xl p-4 mb-6">
              <div className="flex items-center justify-between font-bold">
                <span>Order Total</span>
                <span className="text-accent text-xl">TSh {cartTotal.toLocaleString()}</span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={isSubmitting}
              className="w-full py-3 bg-accent text-accent-foreground rounded-full font-medium hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                "Processing..."
              ) : (
                <>
                  <Check className="h-5 w-5" />
                  Request Order (Email to info@mema.co.tz)
                </>
              )}
            </button>

            <p className="text-xs text-muted-foreground text-center mt-4">
              Your order will be emailed to info@mema.co.tz for processing
            </p>
          </div>
        </div>
      )}

      <Footer />
    </main>
  )
}
