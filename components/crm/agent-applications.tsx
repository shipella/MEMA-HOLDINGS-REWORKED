"use client"

import { useEffect, useState } from "react"
type Application = { id: number; name: string; email: string; phone: string; provider: string }

export default function AgentApplications() {
  const [rows, setRows] = useState<Application[]>([])
  const [allowed, setAllowed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function load() {
    try {
      const res = await fetch("/api/crm/rtm/applications", { cache: "no-store" })
      if (res.status === 403) return
      setAllowed(true)
      if (!res.ok) throw new Error("Could not load applications")
      setRows((await res.json()).applications)
    } catch { setError("Agent applications unavailable. Refresh to retry.") }
  }
  useEffect(() => { void load() }, [])
  async function review(id: number, action: "APPROVE" | "REJECT") {
    if (!window.confirm(`${action === "APPROVE" ? "Approve staff access for" : "Reject"} this application?`)) return
    setBusy(true); setError("")
    try {
      const res = await fetch("/api/crm/rtm/applications", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }),
      })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error)
      await load()
    } catch (e) { setError(e instanceof Error ? e.message : "Review failed") }
    finally { setBusy(false) }
  }
  if (!allowed && !error) return null
  return <section className="crm-panel">
    <h2>Agent applications</h2>
    {error && <p role="alert" className="crm-error">{error}</p>}
    {rows.length ? <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Pending agent applications">
      <table className="crm-table">
        <thead><tr><th>Applicant</th><th>Contact</th><th>Signup</th><th>Review</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}>
          <td>{row.name}</td><td>{row.email}<br />{row.phone}</td><td>{row.provider}</td>
          <td><div className="crm-form-actions">
            <button disabled={busy} className="crm-button" onClick={() => void review(row.id, "APPROVE")}>Approve</button>
            <button disabled={busy} className="crm-button secondary" onClick={() => void review(row.id, "REJECT")}>Reject</button>
          </div></td>
        </tr>)}</tbody>
      </table>
    </div> : <p>No pending applications.</p>}
    <button className="crm-button secondary" disabled={busy} onClick={() => void load()}>Refresh applications</button>
  </section>
}
