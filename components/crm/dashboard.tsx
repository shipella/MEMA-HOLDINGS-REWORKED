"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import {
  Activity, AlertCircle, ArrowRight, ArrowUpRight, Banknote, CreditCard, FileText,
  LifeBuoy, Package, Plus, ReceiptText, RefreshCw, ShoppingBag, Sprout, Target, Users, Wifi,
} from "lucide-react"
import { formatTZS } from "@/lib/data/products"
import type { CrmModule } from "@/lib/crm/access"

type SeriesPoint = { label: string; invoiced: number; paid: number }
type Overview = {
  leads: number | null
  opportunities: number | null
  won: number | null
  openOpportunities: number | null
  cases: number | null
  credit: number | null
  totalSales: number | null
  invoiceDue: number | null
  ordersCount: number | null
  pendingOrders: number | null
  pipeline: { status: string; _count: { id: number } }[]
  products: { productType: string; _count: { id: number } }[]
  recent: { id: number; name: string; planType: string; status: string; createdAt: string }[]
  recentSales: { id: string; number: string; customerName: string; total: string; paid: string; status: string; createdAt: string }[]
  lowStock: { id: string; slug: string; nameEn: string; stock: number | null; imageUrl: string; category: string }[]
  topProducts: { name: string; quantity: number; revenue: number }[]
  series: { week: SeriesPoint[]; month: SeriesPoint[]; year: SeriesPoint[] }
}
type Period = keyof Overview["series"]

const count = (value: number | null | undefined) => value == null ? "—" : value.toLocaleString("en-TZ")
const compactTZS = (value: number) => {
  if (Math.abs(value) >= 1_000_000) return `TSh ${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`
  if (Math.abs(value) >= 1_000) return `TSh ${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`
  return formatTZS(value)
}
const money = (value: number | null | undefined) => value == null ? "—" : formatTZS(value)

function fallbackSeries(period: Period): SeriesPoint[] {
  const now = new Date()
  if (period === "week") return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6 + index))
    return { label: date.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }), invoiced: 0, paid: 0 }
  })
  if (period === "month") {
    const days = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate()
    return Array.from({ length: days }, (_, index) => ({ label: String(index + 1), invoiced: 0, paid: 0 }))
  }
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1))
    return { label: date.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }), invoiced: 0, paid: 0 }
  })
}

function SalesChart({ points, period, onPeriod }: { points: SeriesPoint[]; period: Period; onPeriod: (period: Period) => void }) {
  const width = 720, height = 282, left = 62, right = 14, top = 16, bottom = 36
  const plotWidth = width - left - right, plotHeight = height - top - bottom
  const max = Math.max(1, ...points.map(point => Math.max(point.invoiced, point.paid)))
  const axisMax = max * 1.12
  const group = plotWidth / Math.max(1, points.length)
  const barWidth = Math.max(5, Math.min(24, group * 0.27))
  const labelEvery = Math.ceil(points.length / 12)
  const y = (value: number) => top + plotHeight - (value / axisMax) * plotHeight
  const totalInvoiced = points.reduce((sum, point) => sum + point.invoiced, 0)
  const totalPaid = points.reduce((sum, point) => sum + point.paid, 0)

  return <div className="sales-chart-wrap">
    <div className="sales-chart-scroll" tabIndex={0} role="region" aria-label="Sales chart. Scroll horizontally on small screens.">
    <div className="sales-chart-head">
      <div>
        <h2>Sales overview</h2>
        <p>Invoiced totals compared with payments recorded for the same period.</p>
      </div>
      <div className="period-toggle" role="group" aria-label="Sales chart period">
        {([["week", "This week"], ["month", "This month"], ["year", "This year"]] as [Period, string][]).map(([value, label]) =>
          <button key={value} type="button" aria-pressed={period === value} onClick={() => onPeriod(value)}>{label}</button>)}
      </div>
    </div>
    <div className="sales-legend" aria-hidden="true">
      <span><i className="legend-invoiced" />Invoiced {compactTZS(totalInvoiced)}</span>
      <span><i className="legend-paid" />Paid {compactTZS(totalPaid)}</span>
    </div>
    <svg className="sales-chart" viewBox={`0 0 ${width} ${height}`} role="img"
      aria-label={`Sales chart. Invoiced ${formatTZS(totalInvoiced)}. Paid ${formatTZS(totalPaid)}.`}>
      {[0, 0.25, 0.5, 0.75, 1].map(fraction => {
        const value = axisMax * fraction
        return <g key={fraction}>
          <line x1={left} x2={width - right} y1={y(value)} y2={y(value)} className="chart-grid" />
          <text x={left - 8} y={y(value) + 4} textAnchor="end" className="chart-axis">{compactTZS(value)}</text>
        </g>
      })}
      {points.map((point, index) => {
        const center = left + group * index + group / 2
        return <g key={`${point.label}-${index}`}>
          <rect className="chart-bar-invoiced" x={center - barWidth - 2} y={y(point.invoiced)} width={barWidth} height={Math.max(0, top + plotHeight - y(point.invoiced))} rx="3">
            <title>{point.label}: invoiced {formatTZS(point.invoiced)}</title>
          </rect>
          <rect className="chart-bar-paid" x={center + 2} y={y(point.paid)} width={barWidth} height={Math.max(0, top + plotHeight - y(point.paid))} rx="3">
            <title>{point.label}: paid {formatTZS(point.paid)}</title>
          </rect>
          {index % labelEvery === 0 && <text x={center} y={height - 10} textAnchor="middle" className="chart-axis">{point.label}</text>}
        </g>
      })}
    </svg>
    {max <= 1 && <p className="chart-empty">No invoiced or paid amounts were recorded for this period.</p>}
    </div>
    <table className="sr-only">
      <caption>Sales chart data</caption>
      <thead><tr><th>Period</th><th>Invoiced</th><th>Paid</th></tr></thead>
      <tbody>{points.map((point, index) => <tr key={index}><td>{point.label}</td><td>{formatTZS(point.invoiced)}</td><td>{formatTZS(point.paid)}</td></tr>)}</tbody>
    </table>
  </div>
}

export default function Dashboard({ preview = false, modules, userName }: {
  preview?: boolean
  modules?: CrmModule[]
  userName?: string
}) {
  const [data, setData] = useState<Overview | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(true)
  const [period, setPeriod] = useState<Period>("week")
  const can = (module: CrmModule) => preview || !modules || modules.includes(module)
  const to = (path: string, module?: CrmModule) => preview ? "/crm/login" : module && !can(module) ? "/crm/settings?access=denied" : path

  const load = async () => {
    if (preview) { setBusy(false); return }
    setBusy(true); setError("")
    try {
      const response = await fetch("/api/crm/overview", { cache: "no-store" })
      const json = await response.json()
      if (!response.ok) throw new Error(json.error || "Workspace unavailable")
      setData(json)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect")
    } finally { setBusy(false) }
  }
  useEffect(() => { void load() }, [])

  const chartPoints = useMemo(() => data?.series[period] ?? fallbackSeries(period), [data, period])
  const totalLeads = data?.leads || 0
  const portfolio = [
    { label: "M2M & Internet", short: "M2M", icon: Wifi, color: "#177245", href: "/crm/opportunities?product=M2M", module: "opportunities" as CrmModule,
      count: data?.products.filter(p => p.productType === "M2M" || p.productType === "FWA").reduce((sum, p) => sum + p._count.id, 0) },
    { label: "Lipa Kwa Simu", short: "LIPA", icon: CreditCard, color: "#b45309", href: "/crm/opportunities?product=LIPA", module: "lipa" as CrmModule,
      count: data?.products.filter(p => p.productType === "LIPA").reduce((sum, p) => sum + p._count.id, 0) },
    { label: "M-Kulima", short: "MKULIMA", icon: Sprout, color: "#0e7490", href: "/crm/opportunities?product=MKULIMA", module: "opportunities" as CrmModule,
      count: data?.products.filter(p => p.productType === "MKULIMA").reduce((sum, p) => sum + p._count.id, 0) },
  ]
  const portfolioTotal = portfolio.reduce((sum, item) => sum + (item.count || 0), 0)
  let donutStart = 0
  const donut = portfolioTotal > 0
    ? `conic-gradient(${portfolio.map(item => {
        const start = donutStart
        donutStart += ((item.count || 0) / portfolioTotal) * 360
        return `${item.color} ${start}deg ${donutStart}deg`
      }).join(", ")})`
    : "#e7eae7"
  const topTotal = data?.topProducts.reduce((sum, product) => sum + product.quantity, 0) || 0

  const metrics = [
    { label: "Total sales", value: money(data?.totalSales), detail: "Commercial invoices, excluding voids", icon: Banknote, tint: "metric-green", module: "sales-invoices" as CrmModule, href: "/crm/sales-invoices" },
    { label: "Invoice due", value: money(data?.invoiceDue), detail: "Outstanding issued and part-paid balances", icon: ReceiptText, tint: "metric-red", module: "sales-invoices" as CrmModule, href: "/crm/sales-invoices" },
    { label: "Open opportunities", value: count(data?.openOpportunities), detail: `${count(data?.won)} won opportunities in the pipeline`, icon: Target, tint: "metric-blue", module: "opportunities" as CrmModule, href: "/crm/opportunities" },
    { label: "Customer leads", value: count(data?.leads), detail: `${count(data?.cases)} open support cases`, icon: Users, tint: "metric-amber", module: "leads" as CrmModule, href: "/crm/leads" },
  ]
  const summaries = [
    { label: "Recorded credit", value: money(data?.credit), detail: "Recorded onboarding payments", icon: CreditCard, href: "/crm/credit", module: "credit" as CrmModule, tint: "summary-green" },
    { label: "Pending orders", value: count(data?.pendingOrders), detail: "Orders waiting for confirmation", icon: ShoppingBag, href: "/crm/orders", module: "orders" as CrmModule, tint: "summary-amber" },
    { label: "Open support cases", value: count(data?.cases), detail: "Cases currently being handled", icon: LifeBuoy, href: "/crm/cases", module: "cases" as CrmModule, tint: "summary-blue" },
  ]

  return <div className="crm-page crm-dashboard">
    {preview && <div className="crm-notice">DESIGN PREVIEW · Read-only layout. No customer records or live statistics are shown. <Link href="/crm/login">Staff sign in ↗</Link></div>}
    <div className="crm-page-heading dashboard-heading">
      <div>
        <span className="crm-overline">MEMA workspace</span>
        <h1>Dashboard</h1>
        <p>{userName && !userName.toLowerCase().startsWith("mema") ? `Welcome back, ${userName.split(" ")[0]}. ` : "Welcome back. "}Your sales, customers and operations at a glance.</p>
      </div>
      <div className="crm-header-actions">
        <button className="crm-button secondary" onClick={load} disabled={busy || preview}>
          <RefreshCw size={15} className={busy ? "spin" : ""} aria-hidden="true" />Refresh
        </button>
        {can("leads") && <Link className="crm-button" href={to("/crm/leads?new=1", "leads")}><Plus size={16} aria-hidden="true" />New lead</Link>}
      </div>
    </div>

    {error && <div className="crm-error" role="alert"><AlertCircle size={20} aria-hidden="true" /><div><strong>We couldn’t load your workspace.</strong><p>{error}</p><button onClick={load}>Try again</button></div></div>}

    <div className="crm-metrics dashboard-metrics">
      {metrics.map(metric => {
        const Icon = metric.icon
        const body = <>
          <span className="crm-metric-label">{metric.label}</span>
          <span className={`metric-icon ${metric.tint}`} aria-hidden="true"><Icon size={19} strokeWidth={1.8} /></span>
          <strong>{busy ? "…" : can(metric.module) ? metric.value : "—"}</strong>
          <small>{can(metric.module) ? metric.detail : "Access required"}</small>
        </>
        return can(metric.module)
          ? <Link key={metric.label} href={to(metric.href, metric.module)} className="metric-card">{body}</Link>
          : <article key={metric.label} className="metric-card">{body}</article>
      })}
    </div>

    <div className="dashboard-summary-strip">
      {summaries.map(summary => {
        const Icon = summary.icon
        return <article key={summary.label} className={`summary-card ${summary.tint}`}>
          <span className="summary-icon" aria-hidden="true"><Icon size={20} strokeWidth={1.8} /></span>
          <span className="summary-copy">
            <span>{summary.label}</span>
            <strong>{busy ? "…" : can(summary.module) ? summary.value : "—"}</strong>
            <small>{can(summary.module) ? summary.detail : "Access required"}</small>
          </span>
          {can(summary.module) && <Link href={to(summary.href, summary.module)} aria-label={`View ${summary.label.toLowerCase()}`}>View<ArrowUpRight size={15} aria-hidden="true" /></Link>}
        </article>
      })}
    </div>

    <div className="dashboard-main-grid">
      <section className="crm-panel dashboard-chart-panel" aria-label="Sales overview">
        {can("sales-invoices") && can("sales")
          ? <SalesChart points={chartPoints} period={period} onPeriod={setPeriod} />
          : <div className="panel-empty"><h2>Sales overview</h2><p>Access to commercial invoices and sales records is required to show this chart.</p>
              <Link href="/crm/settings?access=denied">Request access</Link></div>}
      </section>

      <section className="crm-panel overall-panel" aria-labelledby="overall-information">
        <div className="panel-heading">
          <div><h2 id="overall-information">Overall information</h2><p>Portfolio mix and workspace activity.</p></div>
          <span className="neutral-tag">Live CRM</span>
        </div>
        <div className="portfolio-overview">
          <div className="portfolio-donut" style={{ background: donut }} role="img"
            aria-label={portfolioTotal ? `Opportunity portfolio: ${portfolio.map(item => `${item.label} ${item.count || 0}`).join(", ")}` : "No opportunities recorded"}>
            <span><strong>{data?.opportunities == null ? "—" : count(data.opportunities)}</strong><small>Opportunities</small></span>
          </div>
          <ul className="portfolio-legend">
            {portfolio.map(item => {
              const Icon = item.icon
              const percent = portfolioTotal ? Math.round(((item.count || 0) / portfolioTotal) * 100) : 0
              const content = <><span className="portfolio-legend-icon" style={{ backgroundColor: `${item.color}1f`, color: item.color }} aria-hidden="true"><Icon size={17} /></span>
                <span><strong>{item.label}</strong><small>{can(item.module) ? `${count(item.count)} · ${percent}%` : "Access required"}</small></span></>
              return <li key={item.short}>{can(item.module) ? <Link href={to(item.href, item.module)}>{content}</Link> : <span>{content}</span>}</li>
            })}
          </ul>
        </div>
        <div className="overall-mini-stats">
          <Link href={to("/crm/leads", "leads")}><strong>{count(data?.leads)}</strong><span>Customer leads</span></Link>
          <Link href={to("/crm/opportunities", "opportunities")}><strong>{count(data?.openOpportunities)}</strong><span>Open opportunities</span></Link>
          <Link href={to("/crm/orders", "orders")}><strong>{count(data?.ordersCount)}</strong><span>Orders placed</span></Link>
        </div>
      </section>
    </div>

    <div className="dashboard-lists-grid">
      <section className="crm-panel dashboard-list-panel" aria-labelledby="top-products">
        <div className="panel-heading"><div><h2 id="top-products">Top selling products</h2><p>By units on confirmed, processing and completed orders.</p></div>
          {can("orders") && <Link href={to("/crm/orders", "orders")}>View orders<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>
        {can("orders") && data?.topProducts.length ? <ul className="ranked-product-list">
          {data.topProducts.map((product, index) => <li key={`${product.name}-${index}`}>
            <span className="product-rank-icon" aria-hidden="true"><Package size={18} /></span>
            <span className="ranked-product-copy"><strong>{product.name}</strong><small>{formatTZS(product.revenue)} · {count(product.quantity)} units</small>
              <span className="rank-track"><span style={{ width: `${topTotal ? (product.quantity / topTotal) * 100 : 0}%` }} /></span></span>
            <strong className="rank-percent">{topTotal ? Math.round((product.quantity / topTotal) * 100) : 0}%</strong>
          </li>)}
        </ul> : <p className="list-empty">{can("orders") ? "No confirmed, processing or completed order items yet." : "Orders access required."}</p>}
      </section>

      <section className="crm-panel dashboard-list-panel" aria-labelledby="low-stock">
        <div className="panel-heading"><div><h2 id="low-stock">Low stock products</h2><p>Published tracked items with five or fewer in stock.</p></div>
          {can("catalogue") && <Link href={to("/crm/catalogue", "catalogue")}>View all<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>
        {can("catalogue") && data?.lowStock.length ? <ul className="low-stock-list">
          {data.lowStock.map(product => <li key={product.id}>
            <span className="low-stock-thumb">{product.imageUrl?.startsWith("/") || product.imageUrl?.startsWith("https://")
              ? <img src={product.imageUrl} alt="" loading="lazy" onError={event => { event.currentTarget.style.display = "none" }} />
              : <Package size={18} aria-hidden="true" />}</span>
            <span><strong>{product.nameEn}</strong><small>{product.category}</small></span>
            <span className="stock-count"><strong>{product.stock ?? 0}</strong><small>{product.stock === 0 ? "Out of stock" : "In stock"}</small></span>
          </li>)}
        </ul> : <p className="list-empty">{can("catalogue") ? "No published tracked products are at five or fewer units." : "Catalogue access required."}</p>}
      </section>

      <section className="crm-panel dashboard-list-panel" aria-labelledby="recent-sales">
        <div className="panel-heading"><div><h2 id="recent-sales">Recent sales</h2><p>Latest commercial invoices.</p></div>
          {can("sales-invoices") && <Link href={to("/crm/sales-invoices", "sales-invoices")}>View all<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>
        {can("sales-invoices") && data?.recentSales.length ? <ul className="recent-sales-list">
          {data.recentSales.map(invoice => <li key={invoice.id}>
            <span><strong>{invoice.customerName}</strong><small>{invoice.number} · {new Date(invoice.createdAt).toLocaleDateString("en-GB")}</small></span>
            <span><strong>{formatTZS(Number(invoice.total))}</strong><span className={`status-tag status-${invoice.status}`}>{invoice.status.replaceAll("_", " ").toLowerCase()}</span></span>
          </li>)}
        </ul> : <p className="list-empty">{can("sales-invoices") ? "No commercial invoices have been recorded yet." : "Commercial invoice access required."}</p>}
      </section>
    </div>

    <div className="crm-overview-grid dashboard-pipeline-grid">
      <section className="crm-panel" aria-labelledby="lead-pipeline">
        <div className="panel-heading"><div><h2 id="lead-pipeline">Lead pipeline</h2><p>Every relationship, one step closer.</p></div>
          {can("leads") && <Link href={to("/crm/leads", "leads")}>View leads<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>
        {can("leads") ? <>
          <div className="pipeline-summary"><strong>{busy || data?.leads == null ? (busy ? "…" : "—") : count(data.leads)}</strong><span>total leads in your workspace</span><span className="neutral-tag">Current snapshot</span></div>
          <div className="pipeline-bars">{["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON"].map((status, i) => {
            const value = data?.pipeline.find(s => s.status === status)?._count.id || 0
            return <div key={status}><div><span><i style={{ background: ["#e66239", "#f0b100", "#a3a3a3", "#00b8db", "#00c951"][i] }} />{status.toLowerCase().replaceAll("_", " ")}</span><b>{data ? count(value) : "—"}</b></div>
              <div className="pipeline-track"><span style={{ width: `${totalLeads ? (value / totalLeads) * 100 : 0}%`, background: ["#e66239", "#f0b100", "#a3a3a3", "#00b8db", "#00c951"][i] }} /></div></div>
          })}</div>
        </> : <p className="list-empty">Lead access required.</p>}
      </section>

      <section className="crm-panel business-panel" aria-labelledby="business-portfolio">
        <div className="panel-heading"><div><h2 id="business-portfolio">One MEMA. Three possibilities.</h2><p>Your connected business portfolio.</p></div></div>
        <div className="portfolio-list">{portfolio.map(item => {
          const Icon = item.icon
          return <Link href={to(item.href, item.module)} key={item.short}>
            <span className={`portfolio-icon product-${item.short}`} aria-hidden="true"><Icon size={18} /></span>
            <span><strong>{item.label}</strong><small>{data ? `${count(item.count)} opportunities` : "—"}</small></span>
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        })}</div>
        <div className="crm-support-count"><Activity size={16} aria-hidden="true" /><span>Open support cases</span><strong>{count(data?.cases)}</strong></div>
        {can("cases") && <Link className="crm-button secondary" href={to("/crm/cases", "cases")}>Keep customers moving<ArrowRight size={15} aria-hidden="true" /></Link>}
      </section>
    </div>

    <section className="crm-panel" aria-labelledby="latest-enquiries">
      <div className="panel-heading"><div><h2 id="latest-enquiries">Latest customer enquiries</h2><p>Pick up the conversation where it matters.</p></div>
        {can("leads") && <Link href={to("/crm/leads", "leads")}>See all leads<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>
      {can("leads") ? <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Latest customer enquiries table">
        <table className="crm-table"><thead><tr><th>Customer</th><th>Product interest</th><th>Status</th><th>Received</th><th>Next step</th></tr></thead>
          <tbody>{data?.recent.map(lead => <tr key={lead.id}>
            <td><strong>{lead.name}</strong><small>LEAD-{String(lead.id).padStart(4, "0")}</small></td><td>{lead.planType}</td>
            <td><span className={`status-tag status-${lead.status}`}>{lead.status.toLowerCase()}</span></td>
            <td>{new Date(lead.createdAt).toLocaleDateString("en-GB")}</td>
            <td><Link href={to("/crm/leads", "leads")}>Open record<ArrowUpRight size={14} aria-hidden="true" /></Link></td>
          </tr>)}</tbody></table>
        {!data?.recent.length && <div className="crm-empty"><Users size={27} aria-hidden="true" /><h3>{busy ? "Loading your enquiries…" : error ? "Customer data is unavailable" : "Your next relationship starts here."}</h3>
          <p>{preview ? "Customer enquiries will appear here after sign-in." : error ? "Retry the connection above. No records have been changed." : "New website enquiries and staff-created leads will appear here."}</p>
          {!error && !busy && !preview && <Link href={to("/crm/leads?new=1", "leads")} className="crm-button secondary"><Plus size={15} aria-hidden="true" />Add your first lead</Link>}</div>}
      </div> : <p className="list-empty">Lead access required.</p>}
    </section>

    <div className="crm-footnote"><span className="workspace-dot" aria-hidden="true" />{preview ? "Read-only design preview" : "Metrics are calculated from your accessible MySQL records."}<span>MEMA Holdings · Staff workspace</span></div>
  </div>
}
