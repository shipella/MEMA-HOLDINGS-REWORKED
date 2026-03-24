"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import {
  LayoutDashboard,
  Target,
  Users,
  CreditCard,
  FileText,
  BarChart3,
  BookOpen,
  AlertCircle,
  Briefcase,
  TrendingUp,
  MessageCircle,
  Bot,
  Settings,
  LogOut,
  Globe,
  Bell,
  Search,
  Menu,
  X,
  ChevronDown,
  User,
} from "lucide-react"

const navItems = [
  { label: "Dashboard", href: "/crm", icon: LayoutDashboard },
  { label: "Opportunities", href: "/crm/opportunities", icon: Target },
  { label: "Leads", href: "/crm/leads", icon: Users },
  { label: "Credit", href: "/crm/credit", icon: CreditCard },
  { label: "Invoice", href: "/crm/invoice", icon: FileText },
  { label: "Reports", href: "/crm/reports", icon: BarChart3 },
  { label: "Knowledge Base", href: "/crm/knowledge", icon: BookOpen },
  { label: "Cases", href: "/crm/cases", icon: AlertCircle },
  { label: "Accounts", href: "/crm/accounts", icon: Briefcase },
  { label: "Targets", href: "/crm/targets", icon: TrendingUp },
  { label: "WhatsApp", href: "/crm/whatsapp", icon: MessageCircle },
  { label: "AI Assistant", href: "/crm/ai-assistant", icon: Bot },
]

type CrmNavProps = {
  user: { id: number; email: string; name?: string; role?: string }
}

export default function CrmNav({ user }: CrmNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [isMobileOpen, setIsMobileOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" })
    router.push("/crm/login")
    router.refresh()
  }

  const handleLinkClick = () => {
    window.scrollTo(0, 0)
    setIsMobileOpen(false)
  }

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-slate-200 shadow-sm">
        <div className="flex h-16 items-center justify-between px-4 lg:px-6">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileOpen(!isMobileOpen)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-lg"
            >
              {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/crm" onClick={handleLinkClick} className="flex items-center gap-2">
              <div className="h-8 w-8 bg-gradient-to-br from-red-500 to-red-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">M</span>
              </div>
              <span className="font-bold text-slate-800 hidden sm:block">MEMA CRM</span>
            </Link>
          </div>

          {/* Search */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Right Side */}
          <div className="flex items-center gap-2">
            <button className="p-2 hover:bg-slate-100 rounded-lg relative">
              <Bell className="h-5 w-5 text-slate-600" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
            </button>
            
            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2 p-2 hover:bg-slate-100 rounded-lg"
              >
                <div className="h-8 w-8 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-slate-700 hidden sm:block">
                  {user.email.split('@')[0]}
                </span>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-medium text-slate-800">{user.email}</p>
                    <p className="text-xs text-slate-500 capitalize">{user.role || 'Admin'}</p>
                  </div>
                  <Link
                    href="/crm/settings"
                    onClick={handleLinkClick}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-slate-600 hover:bg-slate-50"
                  >
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full"
                  >
                    <LogOut className="h-4 w-4" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex fixed left-0 top-16 bottom-0 w-64 flex-col bg-white border-r border-slate-200 shadow-sm z-40">
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-r from-red-500 to-red-600 text-white shadow-md"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                )}
              >
                <item.icon className={cn("h-5 w-5", isActive ? "text-white" : "text-slate-400")} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Bottom Links */}
        <div className="p-3 border-t border-slate-200">
          <Link
            href="/"
            onClick={handleLinkClick}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            <Globe className="h-5 w-5 text-slate-400" />
            View Website
          </Link>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-black/50" onClick={() => setIsMobileOpen(false)}>
          <aside 
            className="fixed left-0 top-16 bottom-0 w-72 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="p-3 space-y-1 overflow-y-auto h-full pb-20">
              {navItems.map((item) => {
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleLinkClick}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium",
                      isActive
                        ? "bg-gradient-to-r from-red-500 to-red-600 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </aside>
        </div>
      )}
    </>
  )
}
