"use client"

import { useCallback, useEffect, useState } from "react"
import { MapPin, RefreshCw, Search } from "lucide-react"
import AgentApplications from "./agent-applications"

type Outlet = {
  id: number; name: string; type: string; phone: string | null; region: string | null; city: string | null
  merchantCode: string | null; tillNumber: string | null; status: string
  assignedUser: { id: number; name: string } | null
  visits?: { checkInAt: string; productLine: string; outcome: string; user: { name: string } }[]
}
type Visit = {
  id: number; outcome: string; productLine: string; checkInAt: string; checkOutAt: string | null
  saleAmount: string | number | null; packageName: string | null
  user: { id: number; name: string }; outlet: { id: number; name: string } | null
  photos?: { id: number; contentType: string }[]
}
type VisitDetail = Omit<Visit, "user" | "outlet" | "photos"> & {
  lat: number | null; lng: number | null; notes: string | null; packageRef: string | null
  user: { id: number; name: string; email: string; phone: string | null }
  outlet: {
    id: number; name: string; type: string; phone: string | null; city: string | null; region: string | null
    address: string | null; merchantCode: string | null; tillNumber: string | null; lat: number | null; lng: number | null
  } | null
  photos: { id: number; contentType: string; createdAt: string }[]
}
type Attendance = {
  id: number; checkInAt: string | null; checkOutAt: string | null; selfieTaken: boolean
  user: { id: number; name: string }
}
type StaffOption = { id: number; name: string; email: string }

const money = (v: string | number | null | undefined) =>
  v === null || v === undefined ? "—" : `TSh ${Number(v).toLocaleString("en-US")}`

export default function RtmFieldForce() {
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [visits, setVisits] = useState<Visit[]>([])
  const [attendance, setAttendance] = useState<Attendance[]>([])
  const [users, setUsers] = useState<StaffOption[]>([])
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [selectedVisit, setSelectedVisit] = useState<VisitDetail | null>(null)
  const [detailBusy, setDetailBusy] = useState(false)
  const [detailError, setDetailError] = useState("")

  const load = useCallback(async (q = "") => {
    setBusy(true); setError("")
    try {
      const response = await fetch(`/api/crm/rtm${q ? `?q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Field force data unavailable")
      setOutlets(data.outlets); setVisits(data.visits); setAttendance(data.attendance); setUsers(data.users)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection unavailable")
    } finally { setBusy(false) }
  }, [])

  useEffect(() => { void load() }, [load])

  async function openVisit(id: number) {
    setDetailBusy(true); setDetailError(""); setSelectedVisit(null)
    try {
      const response = await fetch(`/api/crm/rtm?visitId=${id}`, { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not load visit details")
      setSelectedVisit(data.visit)
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Could not load visit details")
    } finally { setDetailBusy(false) }
  }

  async function createOutlet(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("")
    const element = event.currentTarget
    const form = new FormData(element)
    const body: Record<string, unknown> = Object.fromEntries(form)
    if (!body.assignedUserId) delete body.assignedUserId
    else body.assignedUserId = Number(body.assignedUserId)
    for (const key of ["phone", "region", "city", "merchantCode", "tillNumber"]) if (!body[key]) delete body[key]
    try {
      const response = await fetch("/api/crm/rtm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not create outlet")
      setMessage(`Outlet “${data.outlet.name}” added.`)
      element.reset()
      await load(query)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create outlet")
    } finally { setSaving(false) }
  }

  return (
    <div className="crm-page rtm-workspace">
      <div className="crm-page-head">
        <div>
          <h1>RTM field force</h1>
          <p>Outlets, daily attendance and agent visits from the MEMA RTM app.</p>
        </div>
        <button type="button" className="crm-button secondary" onClick={() => void load(query)} disabled={busy}><RefreshCw size={15} />Refresh</button>
      </div>
      {error && <p className="crm-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <AgentApplications />

      <section className="crm-panel">
        <h2>Add outlet</h2>
        <form className="crm-form" onSubmit={createOutlet}>
          <div className="crm-form-grid">
            <label>Outlet name<input name="name" required maxLength={200} placeholder="e.g. Kariakoo Mini Market" /></label>
            <label>Type<select name="type" defaultValue="SHOP">
              <option value="SHOP">Shop / duka</option><option value="SME">SME business</option>
              <option value="LIPA_AGENT">Lipa agent</option><option value="INSTITUTION">Institution</option><option value="OTHER">Other</option>
            </select></label>
            <label>Phone<input name="phone" type="tel" maxLength={40} placeholder="+255…" /></label>
            <label>City / town<input name="city" maxLength={120} placeholder="Dar es Salaam" /></label>
            <label>Region<input name="region" maxLength={120} /></label>
            <label>Assigned agent<select name="assignedUserId" defaultValue="">
              <option value="">Unassigned</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select></label>
            <label>Merchant code<input name="merchantCode" maxLength={40} /></label>
            <label>Till number<input name="tillNumber" maxLength={40} /></label>
          </div>
          <div className="crm-form-actions"><button type="submit" className="crm-button" disabled={saving}>{saving ? "Saving…" : "Add outlet"}</button></div>
        </form>
      </section>

      <section className="crm-panel">
        <h2>Outlets {outlets.length ? `(${outlets.length})` : ""}</h2>
        <label className="crm-search">
          <Search size={16} aria-hidden="true" />
          <input placeholder="Search outlets…" aria-label="Search outlets" value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") void load(query) }} />
        </label>
        {busy ? <p>Loading…</p> : outlets.length ? (
          <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Outlets table">
            <table className="crm-table">
              <thead><tr><th>Outlet</th><th>Type</th><th>Location</th><th>Merchant / Till</th><th>Assigned agent</th><th>Last visited</th><th>Status</th></tr></thead>
              <tbody>{outlets.map(o => (
                <tr key={o.id}>
                  <td><strong>{o.name}</strong>{o.phone ? <span> · {o.phone}</span> : null}</td>
                  <td>{o.type}</td>
                  <td>{[o.city, o.region].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{o.merchantCode || "—"}{o.tillNumber ? ` · Till ${o.tillNumber}` : ""}</td>
                  <td>{o.assignedUser?.name || "Unassigned"}</td>
                  <td>{o.visits?.[0] ? (
                    <span className="visited-badge" title={`${o.visits[0].productLine} · ${o.visits[0].outcome}`}>
                      Visited · {o.visits[0].user.name} · {new Date(o.visits[0].checkInAt).toLocaleDateString("en-GB")}
                    </span>
                  ) : "—"}</td>
                  <td>{o.status}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No outlets yet. Add the first outlet above or import them with a Lipa report.</p>}
      </section>

      <section className="crm-panel">
        <h2>Today’s attendance</h2>
        {busy ? <p>Loading…</p> : attendance.length ? (
          <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Attendance table">
            <table className="crm-table">
              <thead><tr><th>Agent</th><th>Day in</th><th>Day out</th><th>Selfie</th></tr></thead>
              <tbody>{attendance.map(a => (
                <tr key={a.id}>
                  <td>{a.user.name}</td>
                  <td>{a.checkInAt ? new Date(a.checkInAt).toLocaleTimeString("en-GB") : "—"}</td>
                  <td>{a.checkOutAt ? new Date(a.checkOutAt).toLocaleTimeString("en-GB") : "Still in the field"}</td>
                  <td>{a.selfieTaken ? "Yes" : "No"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No check-ins recorded today yet.</p>}
      </section>

      <section className="crm-panel">
        <h2><MapPin size={16} aria-hidden="true" /> Recent visits</h2>
        {busy ? <p>Loading…</p> : visits.length ? (
          <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Recent visits table">
            <table className="crm-table">
              <thead><tr><th>When</th><th>Agent</th><th>Outlet</th><th>Line</th><th>Outcome</th><th>Sale</th><th>Customer data</th></tr></thead>
              <tbody>{visits.map(v => (
                <tr key={v.id}>
                  <td>{new Date(v.checkInAt).toLocaleString("en-GB")}</td>
                  <td>{v.user.name}</td>
                  <td>{v.outlet?.name || "—"}</td>
                  <td>{v.productLine}</td>
                  <td>{v.outcome}{v.packageName ? ` · ${v.packageName}` : ""}</td>
                  <td>{money(v.saleAmount)}</td>
                  <td><button type="button" className="crm-button secondary" onClick={() => void openVisit(v.id)}>
                    View{(v.photos?.length || 0) > 0 ? ` · ${v.photos!.length} photo(s)` : ""}
                  </button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No visits recorded yet. Agents record visits in the RTM app.</p>}
      </section>

      {(detailBusy || detailError || selectedVisit) && (
        <section className="crm-panel" aria-label="Visit details">
          <h2>Customer visit details</h2>
          {detailBusy && <p>Loading visit…</p>}
          {detailError && <p className="crm-error" role="alert">{detailError}</p>}
          {selectedVisit && (
            <>
              <div className="visit-detail-grid">
                <div><small>Customer / outlet</small><strong>{selectedVisit.outlet?.name || "—"}</strong></div>
                <div><small>Agent</small><strong>{selectedVisit.user.name}</strong>{selectedVisit.user.phone ? <span> · {selectedVisit.user.phone}</span> : null}</div>
                <div><small>Product line</small><strong>{selectedVisit.productLine}</strong></div>
                <div><small>Outcome</small><strong>{selectedVisit.outcome}</strong></div>
                <div><small>Checked in</small><strong>{new Date(selectedVisit.checkInAt).toLocaleString("en-GB")}</strong></div>
                <div><small>Checked out</small><strong>{selectedVisit.checkOutAt ? new Date(selectedVisit.checkOutAt).toLocaleString("en-GB") : "—"}</strong></div>
                <div><small>Package</small><strong>{selectedVisit.packageName || selectedVisit.packageRef || "—"}</strong></div>
                <div><small>Sale amount</small><strong>{money(selectedVisit.saleAmount)}</strong></div>
                <div><small>Outlet phone</small><strong>{selectedVisit.outlet?.phone || "—"}</strong></div>
                <div><small>Merchant / till</small><strong>{selectedVisit.outlet?.merchantCode || "—"}{selectedVisit.outlet?.tillNumber ? ` · Till ${selectedVisit.outlet.tillNumber}` : ""}</strong></div>
                <div><small>Location</small><strong>{[selectedVisit.outlet?.address, selectedVisit.outlet?.city, selectedVisit.outlet?.region].filter(Boolean).join(" · ") || "—"}</strong></div>
                <div><small>GPS at visit</small><strong>{selectedVisit.lat !== null && selectedVisit.lng !== null ? `${selectedVisit.lat.toFixed(5)}, ${selectedVisit.lng.toFixed(5)}` : "—"}</strong></div>
                <div><small>Agent notes / serial</small><strong>{selectedVisit.notes || "—"}</strong></div>
              </div>
              <h3 style={{ margin: "0 0 12px" }}>Photos captured by the agent ({selectedVisit.photos.length})</h3>
              {selectedVisit.photos.length ? (
                <div className="visit-photo-grid">
                  {selectedVisit.photos.map((p, i) => (
                    <figure key={p.id}>
                      <a href={`/api/crm/rtm/visit-photo?id=${p.id}`} target="_blank" rel="noreferrer">
                        <img src={`/api/crm/rtm/visit-photo?id=${p.id}`} alt={`Visit photo ${i + 1} for ${selectedVisit.outlet?.name || "customer"}`} loading="lazy" />
                      </a>
                      <figcaption>Photo {i + 1} · {new Date(p.createdAt).toLocaleString("en-GB")}</figcaption>
                    </figure>
                  ))}
                </div>
              ) : <p>No photos were uploaded for this visit.</p>}
              <div className="crm-form-actions" style={{ marginTop: 18 }}>
                <button type="button" className="crm-button secondary" onClick={() => setSelectedVisit(null)}>Close details</button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  )
}
