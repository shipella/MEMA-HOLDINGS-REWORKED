"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, ShoppingCart, X, Plus, Minus, Trash2, Check, Send, Wifi, Zap } from "lucide-react"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import { toast } from "sonner"
import { useCart } from "@/hooks/use-cart"
import { PACKAGES, formatTZS, type IPackage } from "@/lib/data/products"
import { validateMpesaPhone } from "@/lib/store/cart"

interface CartItem {
  id: number | string
  name: string
  description: string
  price: number
  productType: string
  quantity: number
}

const productIcons: Record<string, React.ElementType> = {
  "4G": Wifi,
  "5G": Zap,
}

const productColors: Record<string, string> = {
  "4G": "from-[#E60000] to-[#B91C1C]",
  "5G": "from-[#111111] to-[#1a1d21]",
}

export default function PackagesPage() {
  // Unified cart — single source of truth is mema_cart_v2 via useCart.
  // Legacy `mema_cart` / `cart` keys auto-migrate inside the store on hydrate,
  // so old saved carts appear here without manual localStorage reads.
  const {
    items: storeItems,
    totalTZS: storeTotal,
    count: storeCount,
    add,
    remove,
    setQty,
    clear: clearStoreCart,
  } = useCart()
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

  // Display adapter: canonical CartLine → legacy drawer shape.
  // Keeps the drawer JSX below working for both numeric package ids
  // ("1") and catalogue slug ids ("fwa-gl738").
  const cart: CartItem[] = storeItems.map((line) => {
    const numericId = Number(line.product.id)
    return {
      id: Number.isFinite(numericId) && line.product.id.trim() !== "" && String(numericId) === line.product.id ? numericId : line.product.id,
      name: line.product.name.en,
      description: line.product.name.en,
      price: line.product.priceTZS,
      productType: line.product.category.toUpperCase(),
      quantity: line.qty,
    }
  })

  const addToCart = (pkg: IPackage) => {
    // One add path for the whole site — goes through the canonical store.
    try {
      add(
        {
          id: pkg.id,
          slug: pkg.slug,
          name: pkg.name.en,
          priceTZS: pkg.priceTZS,
        },
        1,
      )
      toast.success(`${pkg.name.en} added to cart!`, {
        description: "Review your cart and proceed to checkout",
        action: {
          label: "View Cart",
          onClick: () => setShowCart(true),
        },
      })
    } catch (e) {
      console.error("addToCart failed:", e)
      toast.error("Could not add package to cart")
    }
  }

  const removeFromCart = (id: number | string) => {
    remove(String(id))
    toast.info("Item removed from cart")
  }

  const updateQuantity = (id: number | string, delta: number) => {
    const current = storeItems.find((l) => l.product.id === String(id))
    const next = Math.max(0, (current?.qty ?? 1) + delta)
    if (next <= 0) {
      remove(String(id))
    } else {
      setQty(String(id), Math.max(1, next))
    }
  }

  const cartTotal = storeTotal
  const cartCount = storeCount

  const filteredPackages = filter === "ALL"
    ? PACKAGES
    : PACKAGES.filter((p) => p.network === filter)

  const handleCheckout = async () => {
    if (!checkoutForm.name.trim() || !checkoutForm.email.trim() || !checkoutForm.phone.trim()) {
      toast.error("Please fill in all required fields")
      return
    }
    const phoneCheck = validateMpesaPhone(checkoutForm.phone)
    if (!phoneCheck.valid || !phoneCheck.normalized) {
      toast.error(phoneCheck.error ?? "Invalid M-Pesa phone number")
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkoutForm.email.trim())) {
      toast.error("Please enter a valid email address")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: storeItems.map((l) => ({
            id: l.product.id,
            slug: l.product.slug,
            name: l.product.name.en,
            priceTZS: l.product.priceTZS,
            qty: l.qty,
          })),
          phone: phoneCheck.normalized,
          method: "mpesa",
          customerName: checkoutForm.name.trim(),
          customerEmail: checkoutForm.email.trim(),
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) {
        throw new Error((data as { error?: string } | null)?.error ?? `Order failed (${res.status})`)
      }
      toast.success("Order created! Complete it on WhatsApp.", {
        description: (data as { orderId?: string } | null)?.orderId ?? undefined,
      })
      if ((data as { whatsappLink?: string } | null)?.whatsappLink) {
        window.open((data as { whatsappLink: string }).whatsappLink, "_blank", "noopener")
      }
      clearStoreCart()
      setShowCheckout(false)
      setShowCart(false)
      setCheckoutForm({ name: "", email: "", phone: "", notes: "" })
    } catch (e) {
      console.error("packages checkout failed:", e)
      toast.error(e instanceof Error ? e.message : "Checkout failed — please try again")
    } finally {
      setIsSubmitting(false)
    }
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
            <h1 className="text-balance text-4xl font-bold text-foreground md:text-5xl mb-4">
              Our <span className="text-accent">Packages</span>
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl">
              Choose from our range of internet, airtime, and SMS packages. 
              Add to cart and checkout to request an order.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 mb-8">
            {["ALL", "4G", "5G"].map((type) => (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`min-h-[48px] px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  filter === type
                    ? "bg-accent text-accent-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                {type === "ALL" ? "All" : `${type} Packages`}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPackages.map((pkg) => {
              const Icon = productIcons[pkg.network] || Wifi
              const colorClass = productColors[pkg.network] || "from-[#E60000] to-[#B91C1C]"
              const speed = `${pkg.speedMbps} Mbps`
              const featured = pkg.popular
              
              return (
                <div
                  key={pkg.id}
                  className={`relative group rounded-2xl overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-xl ${
                    featured ? "ring-2 ring-accent" : ""
                  }`}
                >
                  {featured && (
                    <div className="absolute top-4 left-4 z-10">
                      <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground uppercase tracking-wider">
                        Featured
                      </span>
                    </div>
                  )}

                  <div className="bg-card border border-border">
                    <div className={`h-2 bg-gradient-to-r ${colorClass}`} />
                    
                    <div className="p-6">
                      <div className="flex min-w-0 flex-wrap items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg bg-gradient-to-r ${colorClass}`}>
                          <Icon className="h-5 w-5 text-white" />
                        </div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">
                          {pkg.network} · {speed}
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-foreground mb-2">{pkg.name.en}</h3>
                      <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                        {pkg.bonus}
                      </p>

                      <div className="flex min-w-0 flex-wrap gap-2 mb-4">
                        <span className="text-xs bg-secondary px-2 py-1 rounded">
                          {speed}
                        </span>
                        <span className="text-xs bg-secondary px-2 py-1 rounded">
                          {pkg.bonus}
                        </span>
                        <span className="text-xs bg-secondary px-2 py-1 rounded">
                          30 Days
                        </span>
                      </div>

                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground uppercase tracking-wider">Price</p>
                          <p className="text-2xl font-bold text-accent">
                            {formatTZS(pkg.priceTZS)}
                          </p>
                        </div>
                        <button
                          onClick={() => addToCart(pkg)}
                          className="min-h-[48px] px-4 py-2 bg-accent text-accent-foreground rounded-full text-sm font-medium hover:opacity-90 transition-all flex items-center gap-1"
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
                            {formatTZS(item.price)}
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
                      <span className="text-accent">{formatTZS(cartTotal)}</span>
                    </div>
                  </div>

                  <Link
                    href="/cart"
                    onClick={() => setShowCart(false)}
                    className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-accent py-3 font-bold text-accent-foreground transition-all hover:opacity-90"
                  >
                    <Send className="h-5 w-5" />
                    Pay with M-Pesa — {formatTZS(cartTotal)}
                  </Link>
                  <button
                    onClick={() => {
                      setShowCheckout(true)
                    }}
                    className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-border py-3 font-semibold text-muted-foreground transition-all hover:border-accent/50 hover:text-foreground"
                  >
                    Or request by email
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
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground text-[16px]"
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
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground text-[16px]"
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
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground text-[16px]"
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
                  className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground text-[16px]"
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
