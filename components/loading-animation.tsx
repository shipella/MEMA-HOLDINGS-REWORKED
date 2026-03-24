"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

interface LoadingAnimationProps {
  className?: string
  text?: string
}

export default function LoadingAnimation({ className, text = "Loading..." }: LoadingAnimationProps) {
  const [progress, setProgress] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    
    let animationId: number
    let startTime = Date.now()
    
    const waveHeight = 20
    const waveCount = 3
    
    const animate = () => {
      const elapsed = Date.now() - startTime
      const progressValue = Math.min((elapsed % 3000) / 3000, 1)
      setProgress(progressValue)
      
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0)
      gradient.addColorStop(0, "#ffffff")
      gradient.addColorStop(0.5, "#dc2626")
      gradient.addColorStop(1, "#991b1b")
      
      ctx.fillStyle = gradient
      
      for (let i = 0; i < waveCount; i++) {
        ctx.beginPath()
        ctx.moveTo(0, canvas.height)
        
        for (let x = 0; x <= canvas.width; x += 5) {
          const y = Math.sin((x / 50) + (elapsed / 500) + (i * Math.PI / waveCount)) * waveHeight + 
                    ((canvas.height / 2) - waveHeight) + 
                    (i * 30)
          ctx.lineTo(x, y)
        }
        
        ctx.lineTo(canvas.width, canvas.height)
        ctx.closePath()
        ctx.globalAlpha = 0.3 + (i * 0.2)
        ctx.fill()
      }
      
      animationId = requestAnimationFrame(animate)
    }
    
    animate()
    
    return () => {
      cancelAnimationFrame(animationId)
    }
  }, [])
  
  return (
    <div className={cn("flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-white via-red-50 to-red-100", className)}>
      <div className="relative w-64 h-32 mb-8">
        <canvas 
          ref={canvasRef} 
          width={256} 
          height={128} 
          className="w-full h-full"
        />
      </div>
      
      <div className="relative">
        <div className="w-48 h-1 bg-red-100 rounded-full overflow-hidden">
          <div 
            className="h-full bg-gradient-to-r from-white via-red-500 to-red-700 rounded-full transition-all duration-300"
            style={{ width: `${progress * 100}%` }}
          />
        </div>
      </div>
      
      <p className="mt-6 text-red-800 font-medium animate-pulse">{text}</p>
    </div>
  )
}

export function PageLoading({ className }: { className?: string }) {
  return (
    <div className={cn("min-h-screen bg-gradient-to-br from-white via-red-50 to-red-100", className)}>
      <LoadingAnimation />
    </div>
  )
}

export function InlineLoader({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
        <div className="w-2 h-2 bg-red-600 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
    </div>
  )
}
