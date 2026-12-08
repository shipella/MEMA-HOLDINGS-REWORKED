"use client"

import { useState } from "react"
import { Download } from "lucide-react"
import { reportOptions, type ReportType } from "@/lib/crm/report-options"

const types = Object.keys(reportOptions) as ReportType[]

export default function Reports({ available }: { available: ReportType[] }) {
  const [selected, setSelected] = useState<ReportType | undefined>(available[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [status, setStatus] = useState("")

  async function download(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    setBusy(true)
    setError("")
    setStatus("Preparing Excel workbook…")
    try {
      const response = await fetch(`/api/crm/reports?type=${selected}`)
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.error || "Could not prepare the workbook. Try again.")
      }
      const filename = response.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1]
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement("a")
      link.href = url
      link.download = filename || `mema-${selected}-report.xlsx`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      setStatus("Excel download started.")
    } catch (error) {
      setStatus("")
      setError(error instanceof Error ? error.message : "Could not download the workbook. Try again.")
    } finally {
      setBusy(false)
    }
  }

  return <div className="crm-page">
    <div className="crm-page-heading"><div>
      <h1>Reports</h1>
      <p>Download detailed Excel workbooks from your CRM records.</p>
    </div></div>
    <section className="crm-panel crm-report-panel" aria-labelledby="report-export-heading">
      <h2 id="report-export-heading">Export a report</h2>
      {selected ? <form onSubmit={download}>
        <label htmlFor="report-type">Report type</label>
        <select id="report-type" value={selected} disabled={busy} aria-describedby="report-description"
          onChange={event => {
            setSelected(event.target.value as ReportType)
            setError("")
            setStatus("")
          }}>
          {types.map(type => <option key={type} value={type} disabled={!available.includes(type)}>
            {reportOptions[type].title}{!available.includes(type) ? " (access required)" : ""}
          </option>)}
        </select>
        <p id="report-description">{reportOptions[selected].description}</p>
        <button className="crm-button" type="submit" disabled={busy}>
          <Download size={16} aria-hidden="true" />Download Excel
        </button>
        <p role="status">{status}</p>
        {error && <p role="alert" className="crm-error">{error}</p>}
      </form> : <p>No reports are available with your current access. Contact an administrator.</p>}
    </section>
  </div>
}
