"use client"

import { useState } from "react"
import { toast } from "sonner"
import { FileText, Plus, Download } from "lucide-react"

export default function InvoicePage() {
  const [invoices, setInvoices] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    name: "",
    phone: "",
    gpsLocation: "",
    requestedPlan: "",
    surveyType: "FIBER",
    amount: "",
  })

  const generateInvoiceNumber = () => {
    const date = new Date()
    return `INV-${date.getFullYear()}${(date.getMonth() + 1).toString().padStart(2, "0")}${date.getDate().toString().padStart(2, "0")}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    
    const newInvoice = {
      id: Date.now(),
      invoiceNumber: generateInvoiceNumber(),
      name: form.name,
      phone: form.phone,
      gpsLocation: form.gpsLocation,
      requestedPlan: form.requestedPlan,
      surveyType: form.surveyType,
      amount: parseFloat(form.amount),
      status: "PENDING",
      createdAt: new Date().toISOString(),
    }
    setInvoices((prev) => [newInvoice, ...prev])
    setShowForm(false)
    setForm({ name: "", phone: "", gpsLocation: "", requestedPlan: "", surveyType: "FIBER", amount: "" })
    toast.success("Invoice generated successfully")
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {showForm ? "Cancel" : "Generate Invoice"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-foreground">Client Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">GPS Location</label>
              <input
                type="text"
                value={form.gpsLocation}
                onChange={(e) => setForm((f) => ({ ...f, gpsLocation: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="e.g., -6.7924, 39.2083"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Requested Plan</label>
              <input
                type="text"
                value={form.requestedPlan}
                onChange={(e) => setForm((f) => ({ ...f, requestedPlan: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="e.g., Fiber 20Mbps"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Survey Type</label>
              <select
                value={form.surveyType}
                onChange={(e) => setForm((f) => ({ ...f, surveyType: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="FIBER">Fiber</option>
                <option value="MICROWAVE">Microwave</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Amount (TSh)</label>
              <input
                type="number"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
          </div>
          <div className="mt-4">
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Generate PDF
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-border">
        {invoices.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="mb-2">No invoices yet.</p>
            <p className="text-sm">Generate invoices for clients needing surveys.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground">Invoice #</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Client</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Plan</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Survey</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Amount</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Status</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNumber}</td>
                  <td className="px-4 py-3">{inv.name}</td>
                  <td className="px-4 py-3">{inv.requestedPlan}</td>
                  <td className="px-4 py-3">{inv.surveyType}</td>
                  <td className="px-4 py-3">TSh {inv.amount?.toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                      {inv.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button className="p-1 hover:bg-secondary rounded">
                      <Download className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
