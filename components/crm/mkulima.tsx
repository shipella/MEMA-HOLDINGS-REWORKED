"use client"

import { useCallback, useEffect, useState } from "react"
import { ArrowLeft, ArrowRight, Mail, RefreshCw, Search, Sprout } from "lucide-react"

type Enquiry = {
  id: number; name: string; phone: string; email: string | null; emailSentAt: string | null
  emailAttempts: number; lastEmailError: string | null; packageSelected: string | null
  location: string | null; status: string; createdAt: string
}
const statuses = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]

export default function MkulimaEnquiries() {
  const [rows, setRows] = useState<Enquiry[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState("")
  const [busy, setBusy] = useState(true)
  const [sending, setSending] = useState<number | null>(null)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  const load = useCallback(async (nextPage: number) => {
    setBusy(true); setError("")
    try {
      const response = await fetch(`/api/crm/mkulima?page=${nextPage}`, { cache: "no-store" })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "M-Kulima enquiries unavailable")
      setRows(data.rows); setTotal(data.total); setPage(data.page)
    } catch (err) {
      setRows([]); setTotal(0)
      setError(err instanceof Error ? err.message : "Connection unavailable")
    } finally { setBusy(false) }
  }, [])

  useEffect(() => { void load(1) }, [load])

  const filtered = rows.filter(row => [row.name, row.email, row.phone, row.location, row.packageSelected]
    .some(value => (value || "").toLowerCase().includes(query.toLowerCase())))

  async function act(id: number, body: Record<string, unknown>, method: "POST" | "PATCH") {
    const response = await fetch("/api/crm/mkulima", {
      method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...body }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || "Request failed")
    return data
  }

  async function sendEmail(enquiry: Enquiry) {
    setSending(enquiry.id); setError(""); setMessage("")
    try {
      await act(enquiry.id, { action: "send-email" }, "POST")
      setMessage(`Acknowledgement email sent to ${enquiry.email}.`)
      await load(page)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Email could not be sent")
      await load(page).catch(() => {})
    } finally { setSending(null) }
  }

  async function changeStatus(enquiry: Enquiry, status: string) {
    setError(""); setMessage("")
    try {
      await act(enquiry.id, { status }, "PATCH")
      setRows(current => current.map(row => row.id === enquiry.id ? { ...row, status } : row))
      setMessage(`Status for ${enquiry.name} saved.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status could not be saved")
    }
  }

  return <div className="crm-page">
    <div className="crm-page-heading"><div>
      <span className="crm-overline">M-KULIMA</span>
      <h1>M-Kulima enquiries</h1>
      <p>Customer inquiries received from the M-Kulima page on the MEMA website.</p>
    </div><div className="crm-header-actions">
      <button className="crm-button secondary" disabled={busy} onClick={() => void load(page)}>
        <RefreshCw size={15} className={busy ? "spin" : ""} aria-hidden="true" />Refresh
      </button>
    </div></div>

    {message && <div role="status" className="crm-success">{message}</div>}
    {error && <div role="alert" className="crm-error">{error}<button onClick={() => void load(page)}>Retry</button></div>}

    <section className="crm-panel">
      <div className="crm-records-toolbar">
        <label className="crm-search"><Search size={17} aria-hidden="true" />
          <input placeholder="Search this page…" aria-label="Search M-Kulima enquiries on this page" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        <span>{busy ? "Loading…" : `${filtered.length} shown · ${total} total enquiries`}</span>
      </div>

      {!busy && !error && filtered.length ? <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="M-Kulima enquiries table">
        <table className="crm-table">
          <thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th>Location</th><th>Inquiry</th><th>Received</th><th>Acknowledgement</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{filtered.map(enquiry => <tr key={enquiry.id}>
            <td><strong>{enquiry.name}</strong><small>MKULIMA-{String(enquiry.id).padStart(4, "0")}</small></td>
            <td>{enquiry.email ? <a href={`mailto:${enquiry.email}`}>{enquiry.email}</a> : "No email"}</td>
            <td><a href={`tel:${enquiry.phone}`}>{enquiry.phone}</a></td>
            <td>{enquiry.location || "—"}</td>
            <td>{enquiry.packageSelected || "—"}</td>
            <td>{new Date(enquiry.createdAt).toLocaleDateString("en-GB")}</td>
            <td>{enquiry.emailSentAt
              ? <span>Sent {new Date(enquiry.emailSentAt).toLocaleDateString("en-GB")}</span>
              : enquiry.emailAttempts > 0
                ? <span>Not sent<small>{enquiry.lastEmailError || "Delivery failed"}</small></span>
                : <span>Not sent</span>}</td>
            <td><select className={`status-select status-${enquiry.status}`} aria-label={`Status for ${enquiry.name}`}
              value={enquiry.status} onChange={e => void changeStatus(enquiry, e.target.value)}>
              {statuses.map(status => <option key={status}>{status}</option>)}
            </select></td>
            <td><button type="button" className="crm-button secondary mkulima-send-button" disabled={!enquiry.email || sending === enquiry.id}
              onClick={() => void sendEmail(enquiry)} aria-label={`${enquiry.emailSentAt || enquiry.emailAttempts ? "Resend email" : "Send email"} acknowledgement to ${enquiry.name}`}>
              <Mail size={15} aria-hidden="true" />{sending === enquiry.id ? "Sending…" : enquiry.emailSentAt || enquiry.emailAttempts ? "Resend email" : "Send email"}
            </button></td>
          </tr>)}</tbody>
        </table>
      </div> : !busy && !error && <div className="crm-empty">
        <Sprout size={30} aria-hidden="true" />
        <h3>{rows.length ? "No matching enquiries" : "No M-Kulima enquiries yet"}</h3>
        <p>{rows.length ? "Try a different search on this page." : "Customer inquiries from the M-Kulima website form will appear here."}</p>
      </div>}

      <div className="crm-pagination">
        <span>Search applies to this page.</span>
        <div>
          <button className="crm-icon-button" aria-label="Previous page" disabled={page <= 1 || busy} onClick={() => void load(page - 1)}><ArrowLeft size={17} aria-hidden="true" /></button>
          <span>Page {page} of {Math.max(1, Math.ceil(total / 50))}</span>
          <button className="crm-icon-button" aria-label="Next page" disabled={page * 50 >= total || busy} onClick={() => void load(page + 1)}><ArrowRight size={17} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  </div>
}
