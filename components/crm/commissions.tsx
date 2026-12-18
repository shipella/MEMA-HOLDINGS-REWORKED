"use client"

import { useCallback, useEffect, useState } from "react"
import { Download, KeyRound, RefreshCw, Sparkles, Upload, Wallet } from "lucide-react"
import type { CommissionSettings } from "@/lib/rtm/commission"

type Entry = {
  id: number; type: string; line: string; amount: string | number; status: string; note: string | null
  createdAt: string; user: { id: number; name: string }
}
type PreviewAgent = {
  agentName: string; qualified: number; hvc: number; userId: number | null; userName: string | null; matchedEmail: string | null
  newQualified: number; newHvc: number; repeatMerchants: number; monthQualified: number; monthHvc: number; weekPay: number
  payout: { accountPay: number; bonus: number; hvcPay: number; total: number }
  projectedMonthPayout: { accountPay: number; bonus: number; hvcPay: number; total: number }
}
type AiSettingsView = {
  enabled: boolean; hasGeminiKey: boolean; geminiKeyLast4: string | null
  hasPlacesKey: boolean; placesKeyLast4: string | null; source: "database" | "environment" | "none"
}
type LipaBatch = {
  id: number; periodType: string; weekStart: string | null; weekEnd: string | null
  fileName: string; totalRows: number; qualifiedRows: number; hvcRows: number; agentCount: number; createdAt: string
}

const money = (v: number | string) => `TSh ${Number(v).toLocaleString("en-US")}`
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export default function Commissions() {
  const now = new Date()
  const [month, setMonth] = useState(now.getUTCMonth() + 1)
  const [year, setYear] = useState(now.getUTCFullYear())
  const [config, setConfig] = useState<CommissionSettings | null>(null)
  const [entries, setEntries] = useState<Entry[]>([])
  const [byLine, setByLine] = useState<Record<string, number>>({ FWA: 0, SME: 0, LIPA: 0, total: 0 })
  const [busy, setBusy] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")
  const [preview, setPreview] = useState<PreviewAgent[] | null>(null)
  const [previewMeta, setPreviewMeta] = useState<{ totalRows: number; qualifiedRows: number; hvcRows: number; newMerchants?: number; skippedRepeats?: number } | null>(null)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [periodType, setPeriodType] = useState<"WEEKLY" | "MONTHLY">("WEEKLY")
  const [weekStart, setWeekStart] = useState("")
  const [weekEnd, setWeekEnd] = useState("")
  const [lipaBatches, setLipaBatches] = useState<LipaBatch[]>([])
  const [aiSettings, setAiSettings] = useState<AiSettingsView | null>(null)
  const [aiGeminiKey, setAiGeminiKey] = useState("")
  const [aiPlacesKey, setAiPlacesKey] = useState("")
  const [aiEnabled, setAiEnabled] = useState(true)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiTest, setAiTest] = useState<{ gemini: { ok: boolean; detail: string }; places: { ok: boolean; detail: string } } | null>(null)
  const [reportPeriod, setReportPeriod] = useState<"daily" | "weekly" | "monthly">("monthly")
  const [reportDate, setReportDate] = useState(() => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10))
  const [reportBusy, setReportBusy] = useState(false)

  const load = useCallback(async () => {
    setBusy(true); setError("")
    try {
      const response = await fetch(`/api/crm/commissions?month=${month}&year=${year}`, { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Commissions unavailable")
      setConfig(data.config); setEntries(data.entries); setByLine(data.byLine); setLipaBatches(data.lipaBatches || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection unavailable")
    } finally { setBusy(false) }
  }, [month, year])

  useEffect(() => { void load() }, [load])

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const response = await fetch("/api/crm/rtm/ai-settings", { cache: "no-store" })
        if (!response.ok || cancelled) return
        const data = await response.json()
        if (!cancelled && data.settings) {
          setAiSettings(data.settings)
          setAiEnabled(Boolean(data.settings.enabled))
        }
      } catch { /* non-admins simply do not see the key panel */ }
    })()
    return () => { cancelled = true }
  }, [])

  async function saveAiSettings() {
    setAiBusy(true); setError(""); setMessage(""); setAiTest(null)
    try {
      const body: Record<string, unknown> = { enabled: aiEnabled }
      if (aiGeminiKey.trim()) body.geminiApiKey = aiGeminiKey.trim()
      if (aiPlacesKey.trim()) body.placesApiKey = aiPlacesKey.trim()
      const response = await fetch("/api/crm/rtm/ai-settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not save AI settings")
      setAiSettings(data.settings)
      setAiGeminiKey(""); setAiPlacesKey("")
      setMessage("AI settings saved. RTM agents will use the new key for work-plan generation.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save AI settings")
    } finally { setAiBusy(false) }
  }

  async function clearAiKey(kind: "gemini" | "places") {
    setAiBusy(true); setError(""); setMessage("")
    try {
      const body = kind === "gemini" ? { geminiApiKey: null } : { placesApiKey: null }
      const response = await fetch("/api/crm/rtm/ai-settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not clear key")
      setAiSettings(data.settings)
      setMessage(kind === "gemini" ? "Gemini key cleared." : "Places key cleared.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear key")
    } finally { setAiBusy(false) }
  }

  async function testAiSettings() {
    setAiBusy(true); setError(""); setMessage("")
    try {
      const response = await fetch("/api/crm/rtm/ai-settings", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "test" }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Connection test failed")
      setAiTest(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connection test failed")
    } finally { setAiBusy(false) }
  }

  async function downloadSalesReport() {
    setReportBusy(true); setError(""); setMessage("")
    try {
      const response = await fetch(`/api/crm/rtm/sales-report?period=${reportPeriod}&date=${reportDate}`, { cache: "no-store" })
      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || "Could not build the sales report")
      }
      const blob = await response.blob()
      const disposition = response.headers.get("Content-Disposition") || ""
      const match = disposition.match(/filename="?([^"]+)"?/)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = match?.[1] || `mema-agent-sales-${reportPeriod}-${reportDate}.xlsx`
      document.body.appendChild(link); link.click(); link.remove()
      URL.revokeObjectURL(url)
      setMessage(`Sales report downloaded (${reportPeriod}, ${reportDate}).`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not download the sales report")
    } finally { setReportBusy(false) }
  }

  async function saveConfig(key: string, value: number) {
    setWorking(true); setError(""); setMessage("")
    try {
      const response = await fetch("/api/crm/commissions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "config", key, value }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not save rate")
      setConfig(data.config); setMessage("Rate saved.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save rate")
    } finally { setWorking(false) }
  }

  async function runFwaMonthly() {
    setWorking(true); setError(""); setMessage("")
    try {
      const response = await fetch("/api/crm/commissions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "run-fwa-monthly", month, year }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Payout run failed")
      setMessage(`Monthly run complete: ${data.created} new ledger entries (transport, voucher/retention where applicable).`)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payout run failed")
    } finally { setWorking(false) }
  }

  async function lipaImport(confirm: boolean) {
    if (!importFile) { setError("Choose the Lipa monthly report (.xlsx) first."); return }
    setWorking(true); setError(""); setMessage("")
    try {
      const form = new FormData()
      form.set("file", importFile)
      form.set("month", String(month)); form.set("year", String(year))
      form.set("confirm", String(confirm))
      form.set("periodType", periodType)
      if (weekStart) form.set("weekStart", weekStart)
      if (weekEnd) form.set("weekEnd", weekEnd)
      const response = await fetch("/api/crm/commissions", { method: "PUT", body: form })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Lipa import failed")
      if (!confirm) {
        setPreview(data.agents)
        setPreviewMeta({ totalRows: data.totalRows, qualifiedRows: data.qualifiedRows, hvcRows: data.hvcRows, newMerchants: data.newMerchants, skippedRepeats: data.skippedRepeats })
        setMessage("Preview ready — check matched agents and new/repeat merchants, then confirm the import.")
      } else {
        setMessage(`Lipa ${periodType === "WEEKLY" ? "weekly" : "monthly"} import confirmed for ${monthNames[month - 1]} ${year}: ${data.created} ledger entries, ${data.newMerchants} new merchant(s) counted, ${data.skippedRepeats} repeat(s) skipped.`)
        setPreview(null); setPreviewMeta(null)
        await load()
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lipa import failed")
    } finally { setWorking(false) }
  }

  const rateInput = (label: string, key: keyof CommissionSettings, hint: string) => (
    <form className="rate-control-form" onSubmit={e => {
      e.preventDefault()
      const value = Number(new FormData(e.currentTarget).get("value"))
      if (Number.isFinite(value)) void saveConfig(key, value)
    }}>
      <label>{label} <span>({hint})</span>
        <input name="value" type="number" min={0} step="any" defaultValue={config ? String(config[key] as number) : ""} required />
      </label>
      <button type="submit" className="crm-button secondary" disabled={working || !config}>Save</button>
    </form>
  )

  return (
    <div className="crm-page rtm-workspace">
      <div className="crm-page-head">
        <div>
          <h1>Commissions &amp; incentives</h1>
          <p>FWA sales each month: 40% on packages 1–9, 45% from package 10. Divide each commission by 1.17 (VAT) and 1.18 (excise duty).</p>
        </div>
        <button type="button" className="crm-button secondary" onClick={() => void load()} disabled={busy}><RefreshCw size={15} />Refresh</button>
      </div>
      {error && <p className="crm-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}

      <section className="crm-panel">
        <div className="crm-form-grid">
          <label>Month<select value={month} onChange={e => setMonth(Number(e.target.value))}>
            {monthNames.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select></label>
          <label>Year<input type="number" value={year} min={2000} max={2100} onChange={e => setYear(Number(e.target.value))} /></label>
        </div>
        <p>
          <strong>{monthNames[month - 1]} {year} totals:</strong>{" "}
          FWA {money(byLine.FWA || 0)} · SME {money(byLine.SME || 0)} · Lipa {money(byLine.LIPA || 0)} ·{" "}
          <strong>All lines {money(byLine.total || 0)}</strong>
        </p>
        <div className="crm-form-actions">
          <button type="button" className="crm-button" onClick={() => void runFwaMonthly()} disabled={working}>
            <Wallet size={15} /> Run FWA transport &amp; retention for {monthNames[month - 1]} {year}
          </button>
        </div>
        <p className="catalogue-note">The monthly run creates transport allowance (per GA band), SME vocha (when enabled) and M2/M3 retention entries for earlier FWA sales. Safe to re-run — entries are idempotent.</p>
      </section>

      <section className="crm-panel">
        <h2>Commission rates</h2>
        {config ? <>
          <p className="catalogue-note">
            FWA: {config.fwaBands.map(b => `M${b.month} ${b.lowPercent}% / ${b.highPercent}%`).join(" · ")}
            {" · "}Transport per GA: {config.transportBands.map(b => `${b.min}${b.max ? `–${b.max}` : "+"}: ${money(b.perGa)}`).join(" · ")}
            {" · "}Lipa bonus: {config.lipaBonusBands.map(b => `${b.min}${b.max ? `–${b.max}` : "+"}: ${money(b.amount)}`).join(" · ")}
          </p>
          {rateInput("SME commission", "smePercent", "% of package price")}
          {rateInput("SME monthly vocha", "smeVoucherAmount", "TSh, 0 = disabled")}
          {rateInput("Lipa per qualified account", "lipaPerQualified", "TSh per account")}
          {rateInput("Lipa HVC amount", "lipaHvcAmount", "TSh per month with ≥1 HVC")}
        </> : <p>Loading rates…</p>}
      </section>

      <section className="crm-panel">
        <h2>Import Lipa weekly report</h2>
        <p className="catalogue-note">Upload each week&rsquo;s transaction report (.xlsx, same structure as the monthly sample). Labelled QUALIFIED accounts are paid per account; merchants already counted earlier this month are skipped. Monthly bonus bands and HVC are applied by the month-end run above. Preview first — nothing is posted until you confirm.</p>
        <div className="crm-form-grid">
          <label>Report file<input type="file" accept=".xlsx" onChange={e => setImportFile(e.target.files?.[0] ?? null)} /></label>
          <label>Period<select value={periodType} onChange={e => setPeriodType(e.target.value as "WEEKLY" | "MONTHLY")}>
            <option value="WEEKLY">Weekly report</option><option value="MONTHLY">Monthly report</option>
          </select></label>
          {periodType === "WEEKLY" && <>
            <label>Week start<input type="date" value={weekStart} onChange={e => setWeekStart(e.target.value)} /></label>
            <label>Week end<input type="date" value={weekEnd} onChange={e => setWeekEnd(e.target.value)} /></label>
          </>}
        </div>
        <div className="crm-form-actions">
          <button type="button" className="crm-button secondary" onClick={() => void lipaImport(false)} disabled={working || !importFile}><Upload size={15} />Preview import</button>
          <button type="button" className="crm-button" onClick={() => void lipaImport(true)} disabled={working || !preview}><Wallet size={15} />Confirm import</button>
        </div>
        {preview && previewMeta && (
          <>
            <p><strong>Preview:</strong> {previewMeta.totalRows} merchant rows · {previewMeta.qualifiedRows} qualified in file · {previewMeta.hvcRows} HVC in file
              {previewMeta.newMerchants !== undefined ? ` · ${previewMeta.newMerchants} new this month · ${previewMeta.skippedRepeats ?? 0} repeats skipped` : ""}</p>
            <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Lipa import preview">
              <table className="crm-table">
                <thead><tr><th>Agent (report)</th><th>CRM user</th><th>New qualified</th><th>Repeats</th><th>Month total</th><th>This import pays</th><th>Projected month total</th></tr></thead>
                <tbody>{preview.map((p, i) => (
                  <tr key={i}>
                    <td>{p.agentName}</td>
                    <td>{p.userName ? `${p.userName} (${p.matchedEmail})` : <strong>UNMATCHED — name must match a CRM user</strong>}</td>
                    <td>{p.newQualified} (HVC {p.newHvc})</td><td>{p.repeatMerchants}</td>
                    <td>{p.monthQualified} qualified · {p.monthHvc} HVC</td>
                    <td>{money(p.weekPay)}</td>
                    <td><strong>{money(p.projectedMonthPayout.total)}</strong></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="crm-panel">
        <h2>Weekly Lipa imports — {monthNames[month - 1]} {year}</h2>
        {lipaBatches.length ? (
          <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Lipa weekly imports">
            <table className="crm-table">
              <thead><tr><th>Period</th><th>File</th><th>Rows</th><th>Qualified in file</th><th>HVC in file</th><th>Agents paid</th><th>Imported</th></tr></thead>
              <tbody>{lipaBatches.map(b => (
                <tr key={b.id}>
                  <td>{b.periodType === "WEEKLY" ? `${b.weekStart?.slice(0, 10) || "?"} → ${b.weekEnd?.slice(0, 10) || "?"}` : "Monthly"}</td>
                  <td>{b.fileName}</td><td>{b.totalRows}</td><td>{b.qualifiedRows}</td><td>{b.hvcRows}</td><td>{b.agentCount}</td>
                  <td>{new Date(b.createdAt).toLocaleDateString("en-GB")}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No Lipa reports imported for this month yet. Upload the first weekly report above.</p>}
      </section>

      <section className="crm-panel">
        <h2><Sparkles size={17} /> AI work-plan keys (RTM app)</h2>
        <p className="catalogue-note">
          The RTM app builds each agent&rsquo;s daily work plan from Google Business/Places listings near their
          position, enriched by Gemini, with a fallback that scores CRM outlets. Keys below are stored encrypted
          on the server and are <strong>never</strong> sent to the app. Leave a field blank to keep the stored key.
          {aiSettings ? ` Current source: ${aiSettings.source}${aiSettings.geminiKeyLast4 ? `, Gemini key ending ${aiSettings.geminiKeyLast4}` : ", no Gemini key set"}${aiSettings.hasPlacesKey ? `, Places key ending ${aiSettings.placesKeyLast4}` : ""}.` : ""}
        </p>
        {aiSettings ? (
          <>
            <div className="crm-form-grid">
              <label>Gemini API key<input type="password" autoComplete="off" value={aiGeminiKey} onChange={e => setAiGeminiKey(e.target.value)} placeholder={aiSettings.hasGeminiKey ? `Stored (…${aiSettings.geminiKeyLast4}) — blank keeps it` : "Paste Gemini API key"} /></label>
              <label>Google Places API key (optional)<input type="password" autoComplete="off" value={aiPlacesKey} onChange={e => setAiPlacesKey(e.target.value)} placeholder={aiSettings.hasPlacesKey ? `Stored (…${aiSettings.placesKeyLast4}) — blank keeps it` : "Places API key (Gemini search used if blank)"} /></label>
              <label>AI work plans<select value={aiEnabled ? "on" : "off"} onChange={e => setAiEnabled(e.target.value === "on")}>
                <option value="on">Enabled</option><option value="off">Disabled (CRM outlet scoring only)</option>
              </select></label>
            </div>
            <div className="crm-form-actions">
              <button type="button" className="crm-button secondary" disabled={aiBusy} onClick={() => void saveAiSettings()}><KeyRound size={15} />Save AI keys</button>
              <button type="button" className="crm-button secondary" disabled={aiBusy} onClick={() => void testAiSettings()}><Sparkles size={15} />Test connections</button>
              {aiSettings.hasGeminiKey && <button type="button" className="crm-button secondary" disabled={aiBusy} onClick={() => void clearAiKey("gemini")}>Clear Gemini key</button>}
              {aiSettings.hasPlacesKey && <button type="button" className="crm-button secondary" disabled={aiBusy} onClick={() => void clearAiKey("places")}>Clear Places key</button>}
            </div>
            {aiTest && (
              <p>
                Gemini: {aiTest.gemini.ok ? "OK" : "FAILED"} — {aiTest.gemini.detail}<br />
                Places: {aiTest.places.ok ? "OK" : "not ready"} — {aiTest.places.detail}
              </p>
            )}
          </>
        ) : (
          <p className="catalogue-note">Only the CRM administrator can view or change AI API keys. Sign in as admin to manage them here.</p>
        )}
      </section>

      <section className="crm-panel">
        <h2>Agent sales report (Excel)</h2>
        <p className="catalogue-note">Daily, weekly or monthly sales for every agent across FWA, SME and Lipa — counts, sales values, commissions, Lipa qualified accounts, plus visits and attendance in the period. Pick any date inside the period.</p>
        <div className="crm-form-grid">
          <label>Period<select value={reportPeriod} onChange={e => setReportPeriod(e.target.value as "daily" | "weekly" | "monthly")}>
            <option value="daily">Daily</option><option value="weekly">Weekly (Mon–Sun)</option><option value="monthly">Monthly</option>
          </select></label>
          <label>Date in period<input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} /></label>
        </div>
        <div className="crm-form-actions">
          <button type="button" className="crm-button" disabled={reportBusy || !reportDate} onClick={() => void downloadSalesReport()}><Download size={15} />Download Excel report</button>
        </div>
      </section>

      <section className="crm-panel">
        <h2>Ledger — {monthNames[month - 1]} {year}</h2>
        {busy ? <p>Loading…</p> : entries.length ? (
          <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Commission ledger">
            <table className="crm-table">
              <thead><tr><th>Date</th><th>Agent</th><th>Line</th><th>Type</th><th>Amount</th><th>Status</th><th>Note</th></tr></thead>
              <tbody>{entries.map(e => (
                <tr key={e.id}>
                  <td>{new Date(e.createdAt).toLocaleDateString("en-GB")}</td>
                  <td>{e.user.name}</td><td>{e.line}</td><td>{e.type}</td>
                  <td><strong>{money(e.amount)}</strong></td><td>{e.status}</td>
                  <td>{e.note || "—"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No commission entries for this month yet.</p>}
      </section>
    </div>
  )
}
