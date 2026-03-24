"use client"

import { useState, useEffect } from "react"
import { Search, ArrowLeft, RefreshCw } from "lucide-react"

export default function WhatsAppPage() {
  const [isLoading, setIsLoading] = useState(true)
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | "default">("default")

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  const requestNotificationPermission = async () => {
    if (!("Notification" in window)) {
      alert("This browser doesn't support notifications")
      return
    }
    
    const permission = await Notification.requestPermission()
    setNotificationPermission(permission)
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col">
      {/* Notification Banner */}
      {notificationPermission === "default" && (
        <div className="bg-gradient-to-r from-green-500 to-green-600 text-white px-4 py-2 flex items-center justify-between">
          <span className="text-sm">Enable notifications to receive message alerts</span>
          <button 
            onClick={requestNotificationPermission}
            className="px-3 py-1 bg-white text-green-600 rounded-full text-sm font-medium hover:bg-green-50"
          >
            Enable
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center">
            <span className="text-white font-semibold">M</span>
          </div>
          <div>
            <h1 className="font-semibold text-slate-800">WhatsApp Business</h1>
            <p className="text-xs text-green-600">Connected</p>
          </div>
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="p-2 hover:bg-slate-100 rounded-lg"
        >
          <RefreshCw className="h-5 w-5 text-slate-600" />
        </button>
      </div>

      {/* WhatsApp Web Iframe */}
      <div className="flex-1 bg-slate-100">
        <iframe
          src="https://web.whatsapp.com/"
          className="w-full h-full border-0"
          allow="camera; microphone; geolocation"
          title="WhatsApp Web"
          onLoad={() => setIsLoading(false)}
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 flex items-center justify-center">
          <div className="text-center">
            <div className="h-12 w-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-slate-600">Loading WhatsApp Web...</p>
          </div>
        </div>
      )}
    </div>
  )
}
