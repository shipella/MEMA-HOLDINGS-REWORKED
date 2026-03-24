"use client"

import { useState, useRef, useEffect } from "react"
import { toast } from "sonner"
import { 
  Plus, 
  Upload, 
  FileText, 
  Phone, 
  MapPin, 
  CheckCircle, 
  XCircle, 
  Clock,
  Search,
  Filter,
  Download,
  Trash2,
  Eye
} from "lucide-react"

type Lead = {
  id: number
  name: string
  phone: string
  planType: string
  packageSelected: string | null
  location: string | null
  gpsLocation: string | null
  status: string
  createdAt: string
  contractFile?: string
}

const PLAN_TYPES = [
  "FTTX Fiber",
  "Dedicated",
  "SME bomba",
  "Master Airtime",
  "Bulk SMS",
  "FWA 5G",
  "FWA 4G",
  "M2M",
  "LIPA",
]

const STATUS_OPTIONS = [
  { value: "NEW", label: "New", color: "bg-blue-100 text-blue-700", icon: Clock },
  { value: "CONTACTED", label: "Contacted", color: "bg-yellow-100 text-yellow-700", icon: Phone },
  { value: "QUALIFIED", label: "Qualified", color: "bg-purple-100 text-purple-700", icon: CheckCircle },
  { value: "PROPOSAL", label: "Proposal", color: "bg-indigo-100 text-indigo-700", icon: FileText },
  { value: "WON", label: "Won", color: "bg-green-100 text-green-700", icon: CheckCircle },
  { value: "LOST", label: "Lost", color: "bg-red-100 text-red-700", icon: XCircle },
]

export default function LeadsClient() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState({
    name: "",
    phone: "",
    planType: "FTTX Fiber",
    packageSelected: "",
    location: "",
    gpsLocation: "",
    status: "NEW",
  })

  useEffect(() => {
    setLoading(true)
    setTimeout(() => {
      setLeads([
        { id: 1, name: "John Smith", phone: "+255 700 123 456", planType: "FWA 5G", packageSelected: "Unlimited 500Mbps", location: "Masaki, Dar es Salaam", gpsLocation: "-6.7924, 39.2083", status: "NEW", createdAt: new Date().toISOString() },
        { id: 2, name: "Sarah Company Ltd", phone: "+255 700 234 567", planType: "Dedicated", packageSelected: "100Mbps Corporate", location: "CBD, Dar es Salaam", gpsLocation: "-6.7980, 39.2200", status: "QUALIFIED", createdAt: new Date().toISOString() },
        { id: 3, name: "Mike Solutions", phone: "+255 700 345 678", planType: "SME bomba", packageSelected: "SME Plus Bundle", location: "Oysterbay, Dar es Salaam", gpsLocation: "-6.7850, 39.2150", status: "PROPOSAL", createdAt: new Date().toISOString() },
      ])
      setLoading(false)
    }, 500)
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    
    setTimeout(() => {
      const newLead: Lead = {
        id: Date.now(),
        ...form,
        packageSelected: form.packageSelected || null,
        location: form.location || null,
        gpsLocation: form.gpsLocation || null,
        createdAt: new Date().toISOString(),
      }
      setLeads([newLead, ...leads])
      setForm({ name: "", phone: "", planType: "FTTX Fiber", packageSelected: "", location: "", gpsLocation: "", status: "NEW" })
      setShowForm(false)
      toast.success("Lead created successfully!")
      setSubmitting(false)
    }, 500)
  }

  const filteredLeads = leads.filter(lead => {
    const matchesSearch = lead.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         lead.phone.includes(searchQuery)
    const matchesStatus = statusFilter === "ALL" || lead.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusStyle = (status: string) => {
    const option = STATUS_OPTIONS.find(s => s.value === status)
    return option || STATUS_OPTIONS[0]
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Leads</h1>
          <p className="text-slate-500">Manage and convert opportunities into leads</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="ALL">All Status</option>
          {STATUS_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Add Form */}
      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Add New Lead</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone *</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Plan Type *</label>
              <select
                value={form.planType}
                onChange={(e) => setForm({ ...form, planType: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {PLAN_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Package Selected</label>
              <input
                type="text"
                value={form.packageSelected}
                onChange={(e) => setForm({ ...form, packageSelected: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Unlimited 500Mbps"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="Physical address"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">GPS Location</label>
              <input
                type="text"
                value={form.gpsLocation}
                onChange={(e) => setForm({ ...form, gpsLocation: e.target.value })}
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="-6.7924, 39.2083"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Lead"}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500">Loading leads...</div>
        ) : filteredLeads.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <FileText className="h-12 w-12 mx-auto mb-4 text-slate-300" />
            <p className="font-medium">No leads found</p>
            <p className="text-sm">Add a lead or adjust your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Client</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Plan</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Location</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLeads.map((lead) => {
                  const statusStyle = getStatusStyle(lead.status)
                  const StatusIcon = statusStyle.icon
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-slate-800">{lead.name}</p>
                          <p className="text-sm text-slate-500">{lead.phone}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{lead.planType}</p>
                          <p className="text-xs text-slate-500">{lead.packageSelected}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-600">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {lead.location || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusStyle.color}`}>
                          <StatusIcon className="h-3 w-3" />
                          {statusStyle.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-500">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button className="p-1.5 hover:bg-slate-100 rounded text-slate-500">
                            <Eye className="h-4 w-4" />
                          </button>
                          <button className="p-1.5 hover:bg-red-50 rounded text-red-500">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        {STATUS_OPTIONS.slice(0, 4).map(opt => {
          const count = leads.filter(l => l.status === opt.value).length
          return (
            <div key={opt.value} className="bg-white rounded-lg border border-slate-200 p-4">
              <div className="flex items-center gap-2 mb-1">
                <opt.icon className="h-4 w-4" style={{ color: opt.color.split(' ')[1].replace('700', '500') }} />
                <span className="text-sm text-slate-500">{opt.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{count}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
