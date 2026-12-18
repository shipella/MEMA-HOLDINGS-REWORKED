"use client"

import { useEffect, useState } from "react"
import { crmModules, defaultModules, isAdmin, moduleKeys, staffRoles, type CrmModule } from "@/lib/crm/access"

type Role = typeof staffRoles[number]
type Staff = { id: number; name: string; email: string; role: string; active: boolean; invited: boolean; modules: CrmModule[] }

function AccessFields({ selected, onChange }: { selected: CrmModule[]; onChange: (values: CrmModule[]) => void }) {
  return <fieldset className="staff-modules">
    <legend>CRM sections this account can access</legend>
    <div>{moduleKeys.map(module => <label key={module}>
      <input type="checkbox" checked={selected.includes(module)} onChange={e =>
        onChange(e.target.checked ? [...selected, module] : selected.filter(value => value !== module))} />
      {crmModules[module]}
    </label>)}</div>
  </fieldset>
}

export default function StaffAccounts() {
  const [users, setUsers] = useState<Staff[]>()
  const [editing, setEditing] = useState<Staff>()
  const [role, setRole] = useState<Role>("Sales Agent")
  const [modules, setModules] = useState(() => defaultModules("Sales Agent"))
  const [active, setActive] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [message, setMessage] = useState("")

  async function load() {
    const response = await fetch("/api/crm/staff")
    const data = await response.json()
    if (!response.ok) throw new Error(data.error)
    setUsers(data.users)
  }
  useEffect(() => { void load().catch(() => setError("Could not load staff accounts. Reload the page to retry.")) }, [])

  async function submit(method: "POST" | "PATCH" | "DELETE", body: object, action: "create" | "edit" | "resend" | "delete") {
    setBusy(true); setError(""); setMessage("")
    try {
      const response = await fetch("/api/crm/staff", {
        method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Could not save the staff account.")
      if (action === "delete") {
        setEditing(undefined)
        setMessage("Account and personal activity permanently deleted.")
      } else if (action === "edit") {
        setEditing(undefined)
        setMessage("Account access saved. Existing sessions for that account were revoked.")
      } else if (data.sent) {
        setMessage(action === "create" ? "Account created. Setup email sent." : "Setup email sent again.")
      } else {
        setMessage(action === "create" ? "Account created. Email could not be sent; use Resend setup email after SMTP is configured." :
          "Email could not be sent. Check the SMTP settings and try again.")
      }
      await load()
      return true
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the staff account.")
      return false
    } finally { setBusy(false) }
  }

  return <div className="crm-page">
    <div className="crm-page-heading"><div><h1>Staff accounts</h1>
      <p>Invite staff, assign role tags and control access to CRM sections.</p></div></div>
    {error && <p role="alert" className="crm-error">{error}</p>}
    {message && <p role="status" className="crm-success">{message}</p>}
    <form className="crm-form crm-panel" onSubmit={async event => {
      event.preventDefault()
      const form = event.currentTarget
      const fields = new FormData(form)
      if (await submit("POST", { name: fields.get("name"), email: fields.get("email"), role, modules }, "create")) form.reset()
    }}>
      <div className="panel-heading"><div><h2>Invite a staff member</h2>
        <p>The email includes a one-time link to set a password and instructions to enroll in 2FA.</p></div></div>
      <div className="crm-form-grid">
        <label>Full name<input name="name" autoComplete="name" required maxLength={120} /></label>
        <label>Work email<input name="email" autoComplete="email" type="email" required maxLength={190} /></label>
        <label>Role tag<select value={role} onChange={event => {
          const next = event.target.value as Role
          setRole(next); setModules(defaultModules(next))
        }}>{staffRoles.map(value => <option key={value}>{value}</option>)}</select></label>
      </div>
      <AccessFields selected={modules} onChange={setModules} />
      <div className="crm-form-actions"><button className="crm-button" disabled={busy}>Create account and send invite</button></div>
    </form>
    {editing && <form key={editing.id} id="staff-access-editor" className="crm-form crm-panel" onSubmit={async event => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      const newRole = fields.get("staff-role")
      await submit("PATCH", { action: "save", id: editing.id, active, modules: editing.modules, role: newRole || undefined }, "edit")
    }}>
      <div className="panel-heading"><div><h2>Access for {editing.name}</h2><p>{editing.email}</p></div></div>
      <div className="crm-form-grid">
        <label>Role tag<select name="staff-role" defaultValue={staffRoles.includes(editing.role as Role) ? editing.role : ""}>
          {!staffRoles.includes(editing.role as Role) && <option value="">{editing.role} (existing)</option>}
          {staffRoles.map(value => <option key={value}>{value}</option>)}
        </select></label>
        <label>Account status<select value={active ? "active" : "inactive"} onChange={event => setActive(event.target.value === "active")}>
          <option value="active">Active</option><option value="inactive">Deactivated</option>
        </select></label>
      </div>
      <AccessFields selected={editing.modules} onChange={values => setEditing({ ...editing, modules: values })} />
      <div className="crm-form-actions"><button className="crm-button" disabled={busy}>Save access</button>
        <button type="button" className="crm-button secondary" onClick={() => setEditing(undefined)}>Cancel</button></div>
    </form>}
    <section className="crm-panel"><div className="panel-heading"><h2>Staff directory</h2></div>
      {!users ? <div className="crm-empty"><p>{error ? "Staff accounts are unavailable." : "Loading staff accounts…"}</p></div> :
      <div className="crm-table-scroll" tabIndex={0} role="region" aria-label="Staff directory table"><table className="crm-table">
        <thead><tr><th>Name</th><th>Role tag</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{users.map(user => <tr key={user.id}>
          <td>{user.name}<small>{user.email}</small></td><td><span className="crm-role-chip">{user.role}</span></td>
          <td>{!user.active ? "Deactivated" : user.invited ? "Awaiting setup" : "Active"}</td>
          <td>{isAdmin(user.role) ? "Protected administrator" : <div className="staff-row-actions">
            <button type="button" disabled={busy} className="crm-button secondary" onClick={() => {
              setEditing(user); setActive(user.active)
              requestAnimationFrame(() => document.querySelector<HTMLSelectElement>("#staff-access-editor select")?.focus())
            }}>Edit access</button>
            <button className="crm-button secondary" style={{color:"#ae1723"}} disabled={busy} onClick={()=>{
              if(confirm(`Permanently delete ${user.name} (${user.email}) and their sessions, visits, photos, GPS, attendance, targets and commissions? Shared customer records will remain. This cannot be undone.`))
                void submit("DELETE",{id:user.id,email:user.email},"delete")
            }}>Delete</button>
            {user.active && user.invited && <button type="button" disabled={busy} className="crm-button secondary"
              onClick={() => void submit("PATCH", { id: user.id, action: "resend" }, "resend")}>Resend setup email</button>}
          </div>}</td>
        </tr>)}</tbody>
      </table></div>}</section>
  </div>
}
