"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Navigation, RefreshCw } from "lucide-react"
import "leaflet/dist/leaflet.css"

type MapVisit = {
  id: number; outletId: number | null; outletName: string; lat: number | null; lng: number | null
  outcome: string; productLine: string; packageName: string | null; saleAmount: number | null
  checkInAt: string; checkOutAt: string | null
}
type MapAgent = {
  userId: number; name: string; role: string; hasPhoto: boolean; online: boolean
  lastPing: { lat: number; lng: number; at: string } | null
  attendance: { checkInAt: string | null; checkOutAt: string | null; selfieTaken: boolean } | null
  visitsToday: MapVisit[]; salesToday: number
}
type MapData = {
  date: string; seeAll: boolean; agents: MapAgent[]
  outlets: {
    id: number; name: string; type: string; city: string | null; lat: number; lng: number
    lastVisit: { at: string; by: string; productLine: string; outcome: string } | null
  }[]
}

const AGENT_COLORS = ["#E60000", "#177245", "#2563eb", "#9333ea", "#d97706", "#0891b2", "#db2777", "#4d7c0f"]
const money = (v: number) => `TSh ${v.toLocaleString("en-US")}`
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]!.toUpperCase()).join("") || "?"
const time = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "—"

export default function RtmLiveMap() {
  const elRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<unknown>(null)
  const layerRef = useRef<unknown>(null)
  const leafletRef = useRef<typeof import("leaflet") | null>(null)
  const [data, setData] = useState<MapData | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [selected, setSelected] = useState<number | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const fittedRef = useRef(false)

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/crm/rtm/map", { cache: "no-store" })
      const json = await response.json()
      if (!response.ok) throw new Error(json.error || "Map data unavailable")
      setData(json); setError("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Map data unavailable")
    } finally { setBusy(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    if (!autoRefresh) return
    const id = setInterval(() => { void load() }, 30000)
    return () => clearInterval(id)
  }, [autoRefresh, load])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const L = (await import("leaflet")).default ?? (await import("leaflet"))
      leafletRef.current = L as typeof import("leaflet")
      if (cancelled || !elRef.current || mapRef.current) return
      const map = L.map(elRef.current, { scrollWheelZoom: true }).setView([-6.8, 39.27], 12)
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map)
      mapRef.current = map
      layerRef.current = L.layerGroup().addTo(map)
      if (!cancelled) setMapReady(true)
    })()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    const L = leafletRef.current as unknown as typeof import("leaflet") | null
    const map = mapRef.current as unknown as import("leaflet").Map | null
    const layer = layerRef.current as unknown as import("leaflet").LayerGroup | null
    if (!L || !map || !layer || !data) return
    layer.clearLayers()
    const bounds: [number, number][] = []
    const outletBounds: [number, number][] = []

    data.agents.forEach((agent, index) => {
      const color = AGENT_COLORS[index % AGENT_COLORS.length]
      const center = agent.lastPing ? [agent.lastPing.lat,agent.lastPing.lng] as [number,number] : null
      if (center) bounds.push(center)
      if (center) {
        const photo = agent.hasPhoto
          ? `<img src="/api/crm/rtm/photo?userId=${agent.userId}" alt="" style="width:44px;height:44px;border-radius:50%;object-fit:cover;display:block" onerror="this.style.display='none'" />`
          : ""
        const icon = L.divIcon({
          className: "",
          iconSize: [52, 66], iconAnchor: [26, 52],
          html: `<div style="text-align:center;font-family:system-ui,Arial,sans-serif"><div style="position:relative;width:44px;height:44px;margin:0 auto;border-radius:50%;border:3px solid ${color};background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;box-shadow:0 3px 10px rgba(0,0,0,.30);overflow:hidden"><span style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">${initials(agent.name)}</span>${photo}</div><div style="position:absolute;top:34px;right:2px;width:14px;height:14px;border-radius:50%;border:2px solid #fff;background:${agent.online ? "#22c55e" : "#9ca3af"}"></div><div style="margin-top:3px;background:rgba(255,255,255,.95);border-radius:6px;padding:1px 6px;font-size:10px;font-weight:700;color:#111827;box-shadow:0 1px 4px rgba(0,0,0,.18);white-space:nowrap">${agent.name.split(" ")[0]} · ${agent.online ? "Online" : "Offline"}</div></div>`,
        })
        const visitsHtml = agent.visitsToday.length
          ? agent.visitsToday.map(v => `<div style="margin-top:6px">• ${v.outletName} — ${v.productLine} · ${v.outcome}${v.saleAmount ? ` · ${money(v.saleAmount)}` : ""}</div>`).join("")
          : "<div style='margin-top:6px'>No visits recorded today yet.</div>"
        const popup = `<div style="font-family:system-ui,Arial,sans-serif;min-width:210px"><strong>${agent.name}</strong> <span style="color:#6b7280">· ${agent.role}</span><div style="margin-top:4px">Status: <strong>${agent.online ? "Online" : "Offline"}</strong> · Last seen ${agent.lastPing ? time(agent.lastPing.at) : "—"}</div><div>Day in: ${time(agent.attendance?.checkInAt ?? null)}${agent.attendance?.checkOutAt ? ` · Day out: ${time(agent.attendance.checkOutAt)}` : ""}</div><div>Visits today: ${agent.visitsToday.length} · Sales: ${money(agent.salesToday)}</div>${visitsHtml}</div>`
        L.marker(center, { icon, keyboard: false }).bindPopup(popup).addTo(layer)
      }

      // Closed-customer / visit markers.
      for (const visit of agent.visitsToday) {
        if (visit.lat === null || visit.lng === null) continue
        bounds.push([visit.lat, visit.lng])
        const sold = visit.saleAmount !== null && visit.saleAmount > 0
        const marker = L.circleMarker([visit.lat, visit.lng], {
          radius: sold ? 9 : 7,
          color: "#ffffff", weight: 2,
          fillColor: sold ? "#177245" : "#d97706",
          fillOpacity: 1,
        })
        marker.bindPopup(`<div style="font-family:system-ui,Arial,sans-serif;min-width:190px"><strong>${visit.outletName}</strong><div>${visit.productLine} · ${visit.outcome}</div>${visit.packageName ? `<div>${visit.packageName}</div>` : ""}${visit.saleAmount ? `<div>Sale: ${money(visit.saleAmount)}</div>` : ""}<div style="color:#6b7280">${time(visit.checkInAt)}${visit.checkOutAt ? ` – ${time(visit.checkOutAt)}` : ""} · Agent: ${agent.name}</div></div>`)
        marker.addTo(layer)
      }
    })

    // Outlet context markers: purple diamond = already visited by an agent
    // (duplicate-visit prevention — coordinate before visiting again);
    // small grey dot = not visited yet.
    for (const outlet of data.outlets) {
      const visitedToday = data.agents.some(a => a.visitsToday.some(v => v.outletId === outlet.id))
      if (visitedToday) continue
      outletBounds.push([outlet.lat, outlet.lng])
      if (outlet.lastVisit) {
        const last = outlet.lastVisit
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:26px;height:26px;background:#7c3aed;border:2px solid #fff;border-radius:7px;transform:rotate(45deg);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-size:13px;box-shadow:0 2px 8px rgba(0,0,0,.35)"><span style="transform:rotate(-45deg)">✓</span></div>`,
          iconSize: [26, 26],
          iconAnchor: [13, 13],
        })
        L.marker([outlet.lat, outlet.lng], { icon, keyboard: false })
          .bindPopup(`<div style="font-family:system-ui,Arial,sans-serif;min-width:200px"><strong>${outlet.name}</strong><div>${outlet.type}${outlet.city ? ` · ${outlet.city}` : ""}</div><div style="margin-top:4px;color:#7c3aed"><strong>Already visited</strong> by ${last.by}</div><div>${new Date(last.at).toLocaleString("en-GB")} · ${last.productLine} · ${last.outcome}</div><div style="color:#6b7280">Coordinate with the visiting agent/supervisor before a duplicate visit.</div></div>`)
          .addTo(layer)
      } else {
        L.circleMarker([outlet.lat, outlet.lng], { radius: 4, color: "#9ca3af", weight: 1, fillColor: "#d1d5db", fillOpacity: 0.8 })
          .bindPopup(`<strong>${outlet.name}</strong><div>${outlet.type}${outlet.city ? ` · ${outlet.city}` : ""}</div>`)
          .addTo(layer)
      }
    }

    const fit = bounds.length ? bounds : outletBounds
    if (fit.length && !fittedRef.current) {
      fittedRef.current = true
      try { map.fitBounds(fit as never, { padding: [48, 48], maxZoom: 15 }) } catch { /* keep default view */ }
    }
  }, [data, mapReady])

  const focusAgent = (agent: MapAgent) => {
    setSelected(agent.userId)
    const map = mapRef.current as unknown as import("leaflet").Map | null
    const point = agent.lastPing
    if (map && point) map.flyTo(point, Math.max(map.getZoom(), 14), { duration: 0.8 })
  }

  return (
    <div className="crm-page rtm-workspace">
      <div className="crm-page-head">
        <div>
          <h1>Live agent map</h1>
          <p>Select a sales agent to see their latest reported position.</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <label style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13 }}>
            <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} /> Auto-refresh (30s)
          </label>
          <button type="button" className="crm-button secondary" onClick={() => void load()} disabled={busy}><RefreshCw size={15} />Refresh</button>
        </div>
      </div>
      {error && <p className="crm-error" role="alert">{error}</p>}
      {data && (
        <p className="catalogue-note">
          Showing <strong>{data.date}</strong> · {data.agents.length} agent(s) ·{" "}
          {data.agents.reduce((n, a) => n + a.visitsToday.length, 0)} visit(s) today ·{" "}
          {data.agents.reduce((n, a) => n + a.salesToday, 0) > 0 ? `Sales ${money(data.agents.reduce((n, a) => n + a.salesToday, 0))}` : "No sales recorded yet today"}
          {data.seeAll ? "" : " · You see your own movement only"}
        </p>
      )}
      {data && data.agents.length > 0 && (
        <ol style={{listStyle:"decimal",paddingLeft:28,margin:"16px 0"}}>
          {data.agents.map(agent=><li key={agent.userId} style={{padding:"7px 0"}}>
            {agent.lastPing && mapReady ? <a href="#agent-map" onClick={()=>focusAgent(agent)}
              style={{textDecoration:"underline",fontWeight:selected===agent.userId?700:500}}>{agent.name}</a> : agent.name}
            {" · "}{!agent.lastPing?"No location today":agent.online?"Online":"Last seen "+time(agent.lastPing.at)}
            {" · "}{agent.visitsToday.length} visits · {money(agent.salesToday)}
          </li>)}
        </ol>
      )}
      <div className="crm-panel" style={{ padding: 8 }}>
        <div id="agent-map" ref={elRef} style={{ height: 620, width: "100%", borderRadius: 12, overflow: "hidden", zIndex: 0 }} aria-label="Live agent map" />
        <p className="catalogue-note" style={{ marginTop: 8 }}>
          <span aria-hidden="true" style={{ color: "#177245" }}>●</span> Green marker = sale/closed customer ·{" "}
          <span aria-hidden="true" style={{ color: "#d97706" }}>●</span> Amber = visit without sale ·{" "}
          Avatar bubble = agent (green dot online, grey offline) ·{" "}
          <span aria-hidden="true" style={{ color: "#7c3aed" }}>◆</span> Purple diamond = customer already visited (by whom and when — avoid duplicate visits) · Grey dots = outlets not yet visited.
        </p>
      </div>
      {!data && !error && <p>Loading live map…</p>}
      {data && data.agents.every(a => !a.lastPing && a.visitsToday.length === 0) && (
        <p className="catalogue-note">No agent movement recorded today yet. When agents check in from the RTM app, their locations and visits will appear here.</p>
      )}
    </div>
  )
}
