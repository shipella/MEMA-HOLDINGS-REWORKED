"use client"

import { useState, useRef, useEffect } from "react"
import { toast } from "sonner"
import * as XLSX from "xlsx"

type Opportunity = {
  id: number
  name: string
  phone: string
  productType: string
  status: string
  region: string | null
  district: string | null
  businessType: string | null
  createdAt: string
  owner: { name: string } | null
}

const PRODUCT_TYPES = ["FWA", "M2M", "LIPA", "MKULIMA", "FTTX_FIBER", "DEDICATED", "SME_BOMBA", "MASTER_AIRTIME", "BULK_SMS"]

export default function OpportunitiesClient() {
  const [list, setList] = useState<Opportunity[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    name: "",
    phone: "",
    productType: "FWA",
    region: "",
    district: "",
    businessType: "",
  })

  useEffect(() => {
    fetch("/api/opportunities")
      .then((r) => r.json())
      .then((data) => {
        setList(Array.isArray(data) ? data : [])
      })
      .catch(() => setList([]))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          phone: form.phone.trim(),
          productType: form.productType,
          region: form.region.trim() || undefined,
          district: form.district.trim() || undefined,
          businessType: form.businessType.trim() || undefined,
        }),
      })
      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? "Failed to create")
        return
      }
      const created = await res.json()
      setList((prev) => [created, ...prev])
      setForm({ name: "", phone: "", productType: "FWA", region: "", district: "", businessType: "" })
      setShowForm(false)
      toast.success("Opportunity created successfully")
    } catch {
      toast.error("Network error")
    } finally {
      setSubmitting(false)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data)
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json(sheet)

      if (!Array.isArray(json) || json.length === 0) {
        toast.error("No data found in file")
        return
      }

      const requiredColumns = ["Name", "Phone"]
      const firstRow = json[0] as Record<string, unknown>
      const columns = Object.keys(firstRow).map((k) => k.toLowerCase().trim())

      const hasRequired = requiredColumns.some((col) =>
        columns.some((c) => c.includes(col.toLowerCase()))
      )

      if (!hasRequired) {
        toast.error("File must have Name and Phone columns")
        return
      }

      const opportunities = json.map((row: any) => {
        const getValue = (key: string) => {
          const match = Object.keys(row).find(
            (k) => k.toLowerCase().trim() === key.toLowerCase()
          )
          return match ? row[match] : ""
        }

        return {
          name: String(getValue("Name") || getValue("name") || ""),
          phone: String(getValue("Phone") || getValue("phone") || ""),
          businessType: String(getValue("Business Type") || getValue("business type") || getValue("businesstype") || ""),
          district: String(getValue("District") || getValue("district") || ""),
          region: String(getValue("Region") || getValue("region") || ""),
          productType: "FWA",
        }
      }).filter((o) => o.name && o.phone)

      for (const opp of opportunities) {
        try {
          const res = await fetch("/api/opportunities", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(opp),
          })
          if (res.ok) {
            const created = await res.json()
            setList((prev) => [created, ...prev])
          }
        } catch (err) {
          console.error("Error creating opportunity:", err)
        }
      }

      toast.success(`Imported ${opportunities.length} opportunities`)
    } catch (err) {
      console.error("Error reading file:", err)
      toast.error("Failed to read file")
    } finally {
      setUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {showForm ? "Cancel" : "New Opportunity"}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {uploading ? "Importing..." : "Import Excel/CSV"}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-foreground">Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Phone *</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Product Type</label>
              <select
                value={form.productType}
                onChange={(e) => setForm((f) => ({ ...f, productType: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {PRODUCT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Business Type</label>
              <input
                type="text"
                value={form.businessType}
                onChange={(e) => setForm((f) => ({ ...f, businessType: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="e.g., Retail, Manufacturing"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Region</label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">District</label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm((f) => ({ ...f, district: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-md border border-border px-4 py-2 text-sm hover:bg-muted"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-border">
        {loading ? (
          <div className="p-8 text-center text-muted-foreground">Loading…</div>
        ) : list.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <p className="mb-2">No opportunities yet.</p>
            <p className="text-sm">Upload opportunities to start.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground">Name</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Phone</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Product</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Status</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Region</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">District</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Owner</th>
              </tr>
            </thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.id} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="px-4 py-3">{o.name}</td>
                  <td className="px-4 py-3">{o.phone}</td>
                  <td className="px-4 py-3">{o.productType}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      o.status === "WON" ? "bg-green-100 text-green-800" :
                      o.status === "NEW" ? "bg-blue-100 text-blue-800" :
                      o.status === "LOST" ? "bg-red-100 text-red-800" :
                      "bg-gray-100 text-gray-800"
                    }`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">{o.region ?? "—"}</td>
                  <td className="px-4 py-3">{o.district ?? "—"}</td>
                  <td className="px-4 py-3">{o.owner?.name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
