"use client"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { LayoutDashboard, Target, Users, CreditCard, FileText, BarChart3, BookOpen, LifeBuoy, Briefcase, TrendingUp, Settings, LogOut, ArrowUpRight, PanelLeft, Bell, Package, ChevronRight, X, Sprout, MapPin, Wallet, Navigation } from "lucide-react"
import { isAdmin, moduleForPath, type CrmModule } from "@/lib/crm/access"

const sections = [
  { label: "Workspace", items: [["Overview", "/crm", LayoutDashboard], ["Opportunities", "/crm/opportunities", Target], ["Leads & customers", "/crm/leads", Users]] },
  { label: "Commerce", items: [["Catalogue", "/crm/catalogue", BookOpen], ["Orders", "/crm/orders", Briefcase], ["Sales", "/crm/sales", CreditCard], ["Commercial invoices", "/crm/sales-invoices", FileText], ["Lipa applications", "/crm/lipa", Users], ["Lipa TANQR", "/crm/lipa/tanqr", FileText]] },
  { label: "Business", items: [["Credit ledger", "/crm/credit", CreditCard], ["Survey invoices", "/crm/invoice", FileText], ["V-Accounts", "/crm/accounts", Briefcase], ["M-Kulima enquiries", "/crm/mkulima", Sprout], ["Targets", "/crm/targets", TrendingUp], ["Reports", "/crm/reports", BarChart3]] },
  { label: "Field force", items: [["RTM field force", "/crm/rtm", MapPin], ["Live agent map", "/crm/rtm/map", Navigation], ["Commissions", "/crm/commissions", Wallet]] },
  { label: "Resources", items: [["Support cases", "/crm/cases", LifeBuoy], ["Knowledge base", "/crm/knowledge", BookOpen], ["Staff accounts", "/crm/staff", Users], ["Settings", "/crm/settings", Settings]] },
]

type Notice = { title: string; detail: string; href: string; ids?:string[] }
type User = { id: number; email: string; name?: string; role?: string; photoUrl?: string | null; modules?: CrmModule[] }

function Avatar({ user, initials, large = false }: { user: User; initials: string; large?: boolean }) {
  return <span className={`crm-avatar${large ? " crm-avatar-lg" : ""}`} aria-hidden="true">
    {user.photoUrl ? <img src={user.photoUrl} alt="" /> : initials}
  </span>
}

export default function CrmNav({ user, preview = false }: { user: User; preview?: boolean }) {
  const path = usePathname(), router = useRouter()
  const [open, setOpen] = useState(false)           // mobile off-canvas
  const [collapsed, setCollapsed] = useState(false) // desktop icon rail
  const [narrow, setNarrow] = useState(false)
  const [menu, setMenu] = useState<"bell" | "profile" | null>(null)
  const [notices, setNotices] = useState<Notice[]>([])
  const toggleRef = useRef<HTMLButtonElement>(null)
  const bellRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const bellButtonRef = useRef<HTMLButtonElement>(null)
  const profileButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => { setOpen(false); setMenu(null) }, [path])
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 950px)")
    const update = () => setNarrow(mq.matches)
    update(); mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      if (menu) { const r = menu === "bell" ? bellButtonRef : profileButtonRef; setMenu(null); r.current?.focus() }
      else if (open) { setOpen(false); toggleRef.current?.focus() }
    }
    const onDown = (e: MouseEvent) => {
      if (menu === "bell" && bellRef.current && !bellRef.current.contains(e.target as Node)) setMenu(null)
      if (menu === "profile" && profileRef.current && !profileRef.current.contains(e.target as Node)) setMenu(null)
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("mousedown", onDown)
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown) }
  }, [menu, open])

  useEffect(() => {
    if (preview) {
      setNotices([{ title: "Design preview", detail: "Live notifications appear here after staff sign-in.", href: "/crm/login" }])
      return
    }
    let version = 0
    const refresh = async () => {
      const current = ++version
      const items: Notice[] = []
      try {
        const res=await fetch("/api/crm/notifications",{cache:"no-store"})
        if(!res.ok)return
        const records:Record<string,string[]>=await res.json()
        function add(group:string,singular:string,plural:string,detail:string){
          const href=`/crm/${group}`,ids=records[group]
          let seen=new Set<string>()
          try{seen=new Set(JSON.parse(localStorage.getItem(`reviewed:${user.id}:${href}`)||"[]"))}catch{}
          const count=ids.filter(id=>!seen.has(id)).length
          if(count)items.push({href,ids,detail,title:`${count} ${count===1?singular:plural}`})
        }
        add("orders","pending order","pending orders","Confirm stock and contact the customer.")
        add("lipa","new Lipa application","new Lipa applications","Documents are waiting for review.")
        add("catalogue","catalogue item low on stock","catalogue items low on stock","Check quantities in the catalogue.")
        if(version===current)setNotices(items)
      } catch { /* notifications are best-effort; the workspace itself reports errors */ }
    }
    void refresh()
    const events=["crm:refresh-notices","focus","storage"]
    events.forEach(event=>window.addEventListener(event,refresh))
    return () => { version++;events.forEach(event=>window.removeEventListener(event,refresh)) }
  }, [preview,path,user.id,menu==="bell"])

  const active = sections.flatMap(s => s.items).find(i => i[1] === path)?.[0] || "Overview"
  const allowed = (href: string) => {
    if (href === "/crm/staff") return !preview && !!user.role && isAdmin(user.role)
    const module = moduleForPath(href)
    return !module || !user.modules || user.modules.includes(module)
  }
  const home = preview ? "/crm/preview" : allowed("/crm") ? "/crm" : "/crm/settings"
  const sidebarVisible = narrow ? open : !collapsed
  const toggleSidebar = () => { if (narrow) setOpen(!open); else setCollapsed(!collapsed) }
  const initials = (user.name || user.email).slice(0, 2).toUpperCase()
  const signOut = async () => { if (!preview) await fetch("/api/auth/logout", { method: "POST" }); router.push("/crm/login"); router.refresh() }

  return <>
    <header className="crm-topbar">
      <button ref={toggleRef} className="crm-toggle" onClick={toggleSidebar} aria-label={sidebarVisible ? "Close workspace menu" : "Open workspace menu"} aria-expanded={sidebarVisible} aria-controls="crm-sidebar">
        <PanelLeft size={19} />
      </button>
      <div className="crm-breadcrumb" aria-label="Breadcrumb"><span className="crm-breadcrumb-root">Workspace</span><ChevronRight size={13} /><strong>{String(active)}</strong></div>
      <div className="crm-top-right">
        <Link href="/" target="_blank" className="crm-top-link">View website<ArrowUpRight size={13} /></Link>
        <div className="crm-pop-wrap" ref={bellRef}>
          <button ref={bellButtonRef} className="crm-bell" aria-label={`Notifications${notices.length ? `, ${notices.length} unread` : ""}`} aria-haspopup="menu" aria-expanded={menu === "bell"} onClick={() => setMenu(menu === "bell" ? null : "bell")}>
            <Bell size={19} />
            {notices.length > 0 && <span className="crm-bell-badge" aria-hidden="true">{notices.length > 99 ? "99+" : notices.length}</span>}
          </button>
          {menu === "bell" && <div className="crm-menu-pop" role="menu" aria-label="Notifications">
            <div className="crm-pop-head"><strong>Notifications</strong><span>{notices.length ? `${notices.length} new` : "All caught up"}</span></div>
            {notices.length ? notices.map(n => <Link key={n.href} href={n.href} className="crm-notice-item" role="menuitem" onClick={()=>{
              if(n.ids)try{localStorage.setItem(`reviewed:${user.id}:${n.href}`,JSON.stringify(n.ids))}catch{}
              setNotices(items=>items.filter(item=>item.href!==n.href))
              setMenu(null)
            }}>
              <span className="crm-notice-icon"><Package size={16} /></span>
              <span><strong>{n.title}</strong><small>{n.detail}</small></span>
            </Link>) : <p className="crm-pop-empty">No new orders, applications or low-stock alerts.</p>}
            {allowed("/crm") && <Link href="/crm" className="crm-pop-foot" role="menuitem">Go to overview<ArrowUpRight size={13} /></Link>}
          </div>}
        </div>
        <div className="crm-pop-wrap" ref={profileRef}>
          <button ref={profileButtonRef} className="crm-profile-btn" aria-label={`Profile menu for ${user.name || user.email}, ${initials}`} aria-haspopup="menu" aria-expanded={menu === "profile"} onClick={() => setMenu(menu === "profile" ? null : "profile")}>
            <Avatar user={user} initials={initials} />
          </button>
          {menu === "profile" && <div className="crm-menu-pop crm-profile-pop" role="menu" aria-label="Profile">
            <div className="crm-profile-head">
              <Avatar user={user} initials={initials} large />
              <span><strong>{user.name || user.email.split("@")[0]}</strong><small>{user.email}</small></span>
            </div>
            <span className="crm-role-chip">{preview ? "Design preview" : user.role || "Staff"}</span>
            <Link href={preview ? "/crm/login" : "/crm/settings"} className="crm-pop-item" role="menuitem"><Settings size={16} />Account settings</Link>
            <Link href="/" target="_blank" className="crm-pop-item" role="menuitem"><ArrowUpRight size={16} />View website</Link>
            <button className="crm-pop-item crm-pop-danger" role="menuitem" onClick={signOut}><LogOut size={16} />{preview ? "Go to staff sign in" : "Sign out"}</button>
          </div>}
        </div>
      </div>
    </header>
    {open && <button className="crm-overlay" aria-label="Close workspace menu" onClick={() => setOpen(false)} />}
    <aside id="crm-sidebar" className={`crm-sidebar ${open ? "is-open" : ""} ${collapsed ? "is-collapsed" : ""}`}>
      <Link href={home} className="crm-brand">
        <img src="/media/mema-logo-transparent.png" alt="" width="70" height="50" />
        <span className="crm-brand-text">MEMA<small>Workspace</small></span>
      </Link>
      <nav aria-label="Workspace navigation">
        {sections.map(section => {
          const items = section.items.filter(([, href]) => allowed(String(href)))
          if (!items.length) return null
          return <div className="crm-nav-group" key={section.label}><span className="crm-nav-heading">{section.label}</span>
            {items.map(([label, href, Icon]) => { const I = Icon as typeof PanelLeft; return <Link href={preview ? "/crm/login" : String(href)} aria-current={!preview && path === href ? "page" : undefined} title={String(label)} key={String(href)}><I size={18} /><span className="crm-nav-label">{String(label)}</span></Link> })}
          </div>
        })}
      </nav>
      <div className="crm-sidebar-bottom">
        <div className="crm-user"><Avatar user={user} initials={initials} /><span className="crm-user-text"><strong>{user.name || user.email.split("@")[0]}</strong><small>{preview ? "Design preview" : user.role || "Staff"}</small></span></div>
        <button onClick={signOut} aria-label={preview ? "Go to staff sign in" : "Sign out"}><LogOut size={16} /><span className="crm-nav-label">{preview ? "Go to staff sign in" : "Sign out"}</span></button>
      </div>
    </aside>
  </>
}
