"use client"
import { useEffect, useState } from "react"
import { ArrowUp } from "lucide-react"
import { useLang } from "@/lib/i18n"

export default function BackToTop({ onBackToTop }: { onBackToTop: () => void }) {
  const [visible, setVisible] = useState(false)
  const sw = useLang() === "sw"
  useEffect(() => {
    let frame: number | null = null
    const onScroll = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        setVisible(window.scrollY > 600)
        frame = null
      })
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [])
  const label = sw ? "Rudi juu" : "Back to top"
  return (
    <button
      type="button"
      className={`back-to-top${visible ? " is-visible" : ""}`}
      aria-label={label}
      title={label}
      hidden={!visible}
      onClick={onBackToTop}
    >
      <ArrowUp size={22} />
    </button>
  )
}
