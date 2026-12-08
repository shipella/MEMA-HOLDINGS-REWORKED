"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

export default function Activate() {
  const [token, setToken] = useState<string>()
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    const value = window.location.hash.slice(1)
    if (value) {
      setToken(value)
      window.history.replaceState(window.history.state, "", window.location.pathname)
    }
  }, [])

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    if (fields.get("password") !== fields.get("confirm")) return setError("The passwords do not match.")
    setBusy(true); setError("")
    try {
      const response = await fetch("/api/auth/activate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: fields.get("password") }),
      })
      if (!response.ok) throw new Error((await response.json()).error)
      setSaved(true)
    } catch (error) { setError(error instanceof Error ? error.message : "Could not set your password.") }
    finally { setBusy(false) }
  }

  return <main className="crm-activation"><section className="crm-panel crm-report-panel">
    <h1>Set up your MEMA account</h1>
    {saved ? <><p role="status">Password saved. Sign in to set up your authenticator app.</p>
      <Link href="/crm/login" className="crm-button">Continue to sign in</Link></> :
    token ? <form onSubmit={save}>
      <p>Choose a password with at least 16 characters. You’ll enroll in two-factor authentication after signing in.</p>
      <label>New password<input name="password" type="password" minLength={16} maxLength={72} autoComplete="new-password" required /></label>
      <label>Confirm password<input name="confirm" type="password" minLength={16} maxLength={72} autoComplete="new-password" required /></label>
      {error && <p className="crm-error" role="alert">{error}</p>}
      <button className="crm-button" disabled={busy}>{busy ? "Saving…" : "Set password"}</button>
    </form> : <p>Open the setup link from your invitation email. Ask your administrator for a new link if it expired.</p>}
  </section></main>
}
