"use client"

import { useEffect, useState } from "react"
import { Download } from "lucide-react"
import { targetCategories } from "@/lib/crm/target-categories"

type Agent = { id: number; name: string; email: string }
type Target = {
  id: number; userId: number; user: Omit<Agent, "id">; month: number; year: number
  category: keyof typeof targetCategories; target: string; achieved: string
}
type TargetData = { rows: Target[]; agents: Agent[]; canAssign: boolean }
const period = (row: Target) => `${row.year}-${String(row.month).padStart(2, "0")}`

export default function Targets() {
  const [data, setData] = useState<TargetData>()
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [agent, setAgent] = useState("")
  const [category, setCategory] = useState("PACKAGES")
  const [month, setMonth] = useState("")
  const [amount, setAmount] = useState("")

  async function load() {
    const response = await fetch("/api/crm/targets")
    const result = await response.json()
    if (!response.ok) throw new Error(result.error)
    setData(result)
  }
  useEffect(() => { void load().catch(() => setError("Could not load sales targets. Reload the page to try again.")) }, [])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true); setError(""); setMessage("")
    try {
      const response = await fetch("/api/crm/targets", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: Number(agent), category, month, target: Number(amount) }),
      })
      if (!response.ok) throw new Error((await response.json()).error)
      setMessage("Sales target saved.")
      await load()
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the sales target.")
    } finally { setBusy(false) }
  }

  return <div className="crm-page">
    <div className="crm-page-heading"><div>
      <h1>Sales targets</h1><p>Set monthly unit goals for packages, routers, SME sales and Lipa Kwa Simu.</p>
    </div>{data && <a href="/api/crm/targets?format=xlsx" className="crm-button secondary"><Download size={16} />Download Excel</a>}</div>
    {error && <p role="alert" className="crm-error">{error}</p>}
    {message && <p role="status" className="crm-success">{message}</p>}
    {data?.canAssign && <form className="crm-form crm-panel" id="target-form" onSubmit={save}>
      <div className="panel-heading"><div><h2>Assign a monthly target</h2>
        <p>Saving the same agent, category and month updates the existing target.</p></div></div>
      <div className="crm-form-grid">
        <label>Sales agent<select value={agent} onChange={e => setAgent(e.target.value)} required>
          <option value="">Choose a sales agent</option>
          {data.agents.map(person => <option key={person.id} value={person.id}>{person.name} ({person.email})</option>)}
        </select></label>
        <label>Sales category<select value={category} onChange={e => setCategory(e.target.value)}>
          <option value="PACKAGES">Packages</option><option value="ROUTERS">Routers</option><option value="SME">SME</option>
          <option value="LIPA">Lipa Kwa Simu</option>
        </select></label>
        <label>Month<input type="month" value={month} onChange={e => setMonth(e.target.value)} min="2020-01" max="2100-12" required /></label>
        <label>Target (units to sell)<input type="number" value={amount} onChange={e => setAmount(e.target.value)} min={1} max={1000000} step={1} required /></label>
      </div>
      <div className="crm-form-actions"><button className="crm-button" disabled={busy || !data.agents.length}>{busy ? "Saving…" : "Save target"}</button>
        {!data.agents.length && <span>No active sales agents are available.</span>}</div>
    </form>}
    <section className="crm-panel">
      <div className="panel-heading"><h2>Monthly targets</h2></div>
      {data?.rows.length ? <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Monthly targets table"><table className="crm-table">
        <thead><tr><th>Sales agent</th><th>Category</th><th>Month</th><th>Target</th><th>Recorded progress</th></tr></thead>
        <tbody>{data.rows.map(row => <tr key={row.id}>
          <td>{row.user.name}<small>{row.user.email}</small></td><td>{targetCategories[row.category]}</td>
          <td>{period(row)}</td><td>{Number(row.target).toLocaleString("en-TZ")}</td><td>{Number(row.achieved).toLocaleString("en-TZ")}</td>
        </tr>)}</tbody>
      </table></div> : <div className="crm-empty"><p>{data ? "No sales targets have been assigned yet." : error ? "Targets are unavailable." : "Loading sales targets…"}</p></div>}
    </section>
  </div>
}
