"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"

const VODACOM_RED = "#E40000"

export default function CrmLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data?.user) router.replace("/crm")
      })
      .catch(() => {})
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError("")
    setLoading(true)
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) {
        // Generic error — server returns generic message (rate-limited 5/min, CSRF session guarded).
        setError(data.error ?? "Invalid email or password")
        return
      }
      router.push("/crm")
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="relative flex min-h-screen items-center justify-center px-4 py-10"
      style={{
        backgroundColor: "#F5F5F5",
        backgroundImage:
          "radial-gradient(600px 320px at 15% 10%, rgba(228,0,0,0.12), transparent 70%), radial-gradient(700px 380px at 85% 90%, rgba(228,0,0,0.10), transparent 70%), radial-gradient(500px 300px at 85% 10%, rgba(228,0,0,0.06), transparent 70%)",
      }}
    >
      {/* top red accent line */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 h-1"
        style={{ backgroundColor: VODACOM_RED }}
      />
      <div className="relative z-10 w-full" style={{ maxWidth: 400 }}>
        <div
          className="overflow-hidden bg-white"
          style={{
            borderRadius: 18,
            boxShadow: "0 18px 48px rgba(0,0,0,0.12)",
            border: "1px solid #EDEDED",
          }}
        >
          {/* red header */}
          <div
            className="px-6 pb-5 pt-6 text-center"
            style={{ backgroundColor: VODACOM_RED }}
          >
            <div className="mx-auto flex justify-center">
              <span
                className="inline-flex items-center bg-white px-4 py-2"
                style={{ borderRadius: 999 }}
              >
                <img
                  src="/assets/img/mema-logo.png"
                  alt="MEMA logo"
                  className="h-9 w-auto"
                />
              </span>
            </div>
            <div className="mt-3 flex justify-center">
              <span
                className="inline-flex items-center px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white"
                style={{
                  border: "1px solid rgba(255,255,255,0.6)",
                  borderRadius: 999,
                }}
              >
                Vodacom Partner
              </span>
            </div>
            <h1 className="mt-3 text-xl font-semibold text-white">MEMA CRM</h1>
            <p className="mt-1 text-sm text-white/85">Sign in to continue</p>
          </div>

          {/* form body */}
          <div className="px-6 py-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="px-3 py-2 text-sm"
                  style={{
                    backgroundColor: "#FDECEC",
                    color: "#B42318",
                    border: "1px solid #F5C6C2",
                    borderRadius: 10,
                  }}
                >
                  {error}
                </div>
              )}
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-neutral-800"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#E40000] focus:ring-2 focus:ring-[#E40000]/20"
                  style={{ borderRadius: 10, height: 44 }}
                  placeholder="admin@mema.co.tz"
                  autoComplete="username"
                  required
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-neutral-800"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium hover:underline"
                    style={{ color: VODACOM_RED }}
                  >
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full border border-neutral-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#E40000] focus:ring-2 focus:ring-[#E40000]/20"
                  style={{ borderRadius: 10, height: 44 }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-60"
                style={{
                  backgroundColor: VODACOM_RED,
                  height: 48,
                  borderRadius: 999,
                }}
              >
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
            <p className="mt-4 text-center text-sm text-neutral-600">
              Don&apos;t have an account?{" "}
              <Link
                href="/register"
                className="font-medium hover:underline"
                style={{ color: VODACOM_RED }}
              >
                Register
              </Link>
            </p>
            <p className="mt-3 text-center text-sm text-neutral-500">
              <Link href="/" className="underline hover:text-neutral-800">
                Back to website
              </Link>
            </p>
            <p className="mt-4 text-center text-[11px] leading-relaxed text-neutral-400">
              MEMA is an independent Vodacom Partner. Not Vodacom Group.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
