"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { 
  Target, 
  Users, 
  DollarSign, 
  FileText, 
  TrendingUp, 
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle,
  Clock,
  AlertCircle,
  Upload,
  Activity,
  BarChart3,
  PieChart,
  Calendar,
  Filter,
  Download,
  RefreshCw,
  Bell,
  MessageCircle,
  Bot,
  Briefcase,
  CreditCard
} from "lucide-react"

interface StatCard {
  title: string
  value: string
  change: number
  icon: React.ElementType
  color: string
}

interface ActivityItem {
  id: number
  user: string
  action: string
  time: string
  type: "success" | "warning" | "info"
}

export default function CrmDashboard() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [lastUpdate, setLastUpdate] = useState(new Date())

  useEffect(() => {
    setIsLoaded(true)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animationId: number
    const width = canvas.width = window.innerWidth
    const height = canvas.height = 400

    const waveParams = [
      { amplitude: 20, frequency: 0.015, speed: 0.015, offset: 0, color: "rgba(162, 197, 35, 0.15)" },
      { amplitude: 15, frequency: 0.02, speed: 0.02, offset: Math.PI, color: "rgba(230, 0, 0, 0.1)" },
      { amplitude: 10, frequency: 0.025, speed: 0.025, offset: Math.PI * 2, color: "rgba(162, 197, 35, 0.08)" },
    ]

    let time = 0
    const animate = () => {
      time += 1
      ctx.clearRect(0, 0, width, height)

      waveParams.forEach((wave) => {
        ctx.beginPath()
        ctx.moveTo(0, height)

        for (let x = 0; x <= width; x += 5) {
          const y = height - 100 + 
            Math.sin(x * wave.frequency + time * wave.speed + wave.offset) * wave.amplitude
          ctx.lineTo(x, y)
        }

        ctx.lineTo(width, height)
        ctx.closePath()
        ctx.fillStyle = wave.color
        ctx.fill()
      })

      animationId = requestAnimationFrame(animate)
    }

    animate()
    return () => cancelAnimationFrame(animationId)
  }, [])

  const stats: StatCard[] = [
    { title: "Total Opportunities", value: "1,234", change: 12.5, icon: Target, color: "from-green-500 to-green-600" },
    { title: "Active Leads", value: "456", change: 8.2, icon: Users, color: "from-blue-500 to-blue-600" },
    { title: "Revenue (TSh)", value: "45.2M", change: 23.1, icon: DollarSign, color: "from-red-500 to-red-600" },
    { title: "Won Deals", value: "89", change: -2.4, icon: CheckCircle, color: "from-purple-500 to-purple-600" },
    { title: "Pending Credit", value: "23", change: 5.7, icon: Clock, color: "from-yellow-500 to-yellow-600" },
    { title: "V-Accounts", value: "567", change: 15.3, icon: Briefcase, color: "from-indigo-500 to-indigo-600" },
  ]

  const activities: ActivityItem[] = [
    { id: 1, user: "John Smith", action: "Converted lead to opportunity", time: "2 mins ago", type: "success" },
    { id: 2, user: "Sarah Johnson", action: "Uploaded 50 new opportunities", time: "15 mins ago", type: "info" },
    { id: 3, user: "Mike Brown", action: "Payment pending verification", time: "1 hour ago", type: "warning" },
    { id: 4, user: "Emily Davis", action: "Created new invoice", time: "2 hours ago", type: "success" },
    { id: 5, user: "David Wilson", action: "Case marked as resolved", time: "3 hours ago", type: "info" },
  ]

  const kpis = [
    { label: "Daily Leads Target", current: 8, target: 10, unit: "leads" },
    { label: "Weekly Closed Deals", current: 42, target: 50, unit: "deals" },
    { label: "Monthly V-Accounts", current: 178, target: 200, unit: "accounts" },
  ]

  const productBreakdown = [
    { name: "FWA 5G", value: 35, color: "#a2c523" },
    { name: "FWA 4G", value: 28, color: "#e60000" },
    { name: "FTTX Fiber", value: 20, color: "#3b82f6" },
    { name: "M2M", value: 12, color: "#f59e0b" },
    { name: "Lipa", value: 5, color: "#8b5cf6" },
  ]

  return (
    <div className="relative min-h-screen">
      {/* Animated Background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 z-0"
        style={{ background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)" }}
      />

      <div className="relative z-10 p-4 lg:p-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-800">Dashboard</h1>
            <p className="text-slate-500">Welcome back! Here's your sales overview.</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 shadow-sm">
              <Filter className="h-4 w-4" />
              Filter
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 shadow-sm">
              <Download className="h-4 w-4" />
              Export
            </button>
            <button 
              onClick={() => setLastUpdate(new Date())}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg text-sm font-medium hover:opacity-90 shadow-md"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {stats.map((stat, index) => (
            <div
              key={stat.title}
              className={`bg-white rounded-xl p-4 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 animate-in fade-in slide-in-from-bottom-4`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className={`h-10 w-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
                <stat.icon className="h-5 w-5 text-white" />
              </div>
              <p className="text-xs text-slate-500 font-medium">{stat.title}</p>
              <div className="flex items-end justify-between mt-1">
                <p className="text-xl font-bold text-slate-800">{stat.value}</p>
                <div className={`flex items-center text-xs ${stat.change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {stat.change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                  {Math.abs(stat.change)}%
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid lg:grid-cols-3 gap-6 mb-6">
          {/* Performance Chart */}
          <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800">Performance Overview</h3>
              <div className="flex items-center gap-2">
                <button className="px-3 py-1 text-xs font-medium bg-green-100 text-green-700 rounded-full">Weekly</button>
                <button className="px-3 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 rounded-full">Monthly</button>
                <button className="px-3 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 rounded-full">Yearly</button>
              </div>
            </div>
            <div className="h-64 flex items-end justify-between gap-2">
              {[65, 45, 78, 52, 89, 67, 95].map((height, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-2">
                  <div 
                    className="w-full bg-gradient-to-t from-green-500 to-green-400 rounded-t-lg hover:from-green-600 hover:to-green-500 transition-all cursor-pointer relative group"
                    style={{ height: `${height}%` }}
                  >
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      {height}%
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Product Breakdown */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Product Distribution</h3>
            <div className="space-y-4">
              {productBreakdown.map((item, index) => (
                <div key={item.name} className="animate-in fade-in slide-in-from-right-4" style={{ animationDelay: `${index * 100}ms` }}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-slate-600">{item.name}</span>
                    <span className="text-sm font-semibold text-slate-800">{item.value}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.value}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* KPI & Activity Row */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* KPIs */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Key Performance Indicators</h3>
            <div className="space-y-4">
              {kpis.map((kpi, index) => {
                const progress = (kpi.current / kpi.target) * 100
                const isOnTrack = progress >= 80
                return (
                  <div 
                    key={kpi.label} 
                    className="p-4 bg-slate-50 rounded-lg animate-in fade-in slide-in-from-left-4"
                    style={{ animationDelay: `${index * 100}ms` }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-slate-700">{kpi.label}</span>
                      <span className={`text-xs px-2 py-1 rounded-full ${isOnTrack ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {isOnTrack ? 'On Track' : 'Needs Attention'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-3 bg-slate-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${isOnTrack ? 'bg-gradient-to-r from-green-500 to-green-400' : 'bg-gradient-to-r from-yellow-500 to-yellow-400'}`}
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      <span className="text-sm font-semibold text-slate-800 min-w-[80px] text-right">
                        {kpi.current} / {kpi.target} {kpi.unit}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800">Recent Activity</h3>
              <button className="text-sm text-green-600 hover:text-green-700 font-medium">View All</button>
            </div>
            <div className="space-y-4">
              {activities.map((activity, index) => (
                <div 
                  key={activity.id} 
                  className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-50 transition-colors animate-in fade-in slide-in-from-right-4"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                    activity.type === 'success' ? 'bg-green-100' :
                    activity.type === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'
                  }`}>
                    {activity.type === 'success' ? <CheckCircle className="h-4 w-4 text-green-600" /> :
                     activity.type === 'warning' ? <AlertCircle className="h-4 w-4 text-yellow-600" /> :
                     <Activity className="h-4 w-4 text-blue-600" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-700">
                      <span className="font-semibold">{activity.user}</span> {activity.action}
                    </p>
                    <p className="text-xs text-slate-400">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link 
            href="/crm/opportunities"
            className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:opacity-90 transition-all shadow-md hover:shadow-lg"
          >
            <Upload className="h-6 w-6" />
            <div>
              <p className="font-semibold">Upload Leads</p>
              <p className="text-xs text-green-100">Import Excel/CSV</p>
            </div>
          </Link>
          <Link 
            href="/crm/invoice"
            className="flex items-center gap-3 p-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl hover:opacity-90 transition-all shadow-md hover:shadow-lg"
          >
            <FileText className="h-6 w-6" />
            <div>
              <p className="font-semibold">Create Invoice</p>
              <p className="text-xs text-red-100">Generate PDF</p>
            </div>
          </Link>
          <Link 
            href="/crm/whatsapp"
            className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-400 to-green-500 text-white rounded-xl hover:opacity-90 transition-all shadow-md hover:shadow-lg"
          >
            <MessageCircle className="h-6 w-6" />
            <div>
              <p className="font-semibold">WhatsApp</p>
              <p className="text-xs text-green-100">Chat with leads</p>
            </div>
          </Link>
          <Link 
            href="/crm/ai-assistant"
            className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:opacity-90 transition-all shadow-md hover:shadow-lg"
          >
            <Bot className="h-6 w-6" />
            <div>
              <p className="font-semibold">AI Assistant</p>
              <p className="text-xs text-purple-100">Get help now</p>
            </div>
          </Link>
        </div>

        {/* Last Update */}
        <div className="mt-6 text-center text-sm text-slate-400">
          Last updated: {lastUpdate.toLocaleTimeString()}
        </div>
      </div>
    </div>
  )
}
