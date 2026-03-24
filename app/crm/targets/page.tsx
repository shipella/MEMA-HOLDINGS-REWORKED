"use client"

import { useState } from "react"
import { toast } from "sonner"
import { TrendingUp, Plus, Users } from "lucide-react"

export default function TargetsPage() {
  const [targets, setTargets] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    userId: "",
    userName: "",
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    target: "",
  })

  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newTarget = {
      id: Date.now(),
      userName: form.userName,
      month: form.month,
      year: form.year,
      target: parseFloat(form.target),
      achieved: 0,
      createdAt: new Date().toISOString(),
    }
    setTargets((prev) => [newTarget, ...prev])
    setShowForm(false)
    setForm({ userId: "", userName: "", month: new Date().getMonth() + 1, year: new Date().getFullYear(), target: "" })
    toast.success("Target created successfully")
  }

  const getProgress = (target: number, achieved: number) => {
    if (target === 0) return 0
    return Math.min(100, Math.round((achieved / target) * 100))
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {showForm ? "Cancel" : "Set Target"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-sm font-medium text-foreground">Sales Agent</label>
              <input
                type="text"
                value={form.userName}
                onChange={(e) => setForm((f) => ({ ...f, userName: e.target.value, userId: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Agent name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Month</label>
              <select
                value={form.month}
                onChange={(e) => setForm((f) => ({ ...f, month: parseInt(e.target.value) }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {months.map((m, i) => (
                  <option key={i} value={i + 1}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Year</label>
              <select
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: parseInt(e.target.value) }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value={2024}>2024</option>
                <option value={2025}>2025</option>
                <option value={2026}>2026</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Target (TSh)</label>
              <input
                type="number"
                value={form.target}
                onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
          </div>
          <div className="mt-4">
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Create Target
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {targets.length === 0 ? (
          <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
            <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="mb-2">No targets set yet.</p>
            <p className="text-sm">Managers can view team performance here.</p>
          </div>
        ) : (
          targets.map((t) => {
            const progress = getProgress(t.target, t.achieved)
            return (
              <div key={t.id} className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    <span className="font-medium text-foreground">{t.userName}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {months[t.month - 1]} {t.year}
                  </span>
                </div>
                <div className="mb-2">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{progress}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        progress >= 100 ? "bg-green-500" : progress >= 50 ? "bg-yellow-500" : "bg-red-500"
                      }`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Achieved: TSh {t.achieved?.toLocaleString()}</span>
                  <span className="font-medium">Target: TSh {t.target?.toLocaleString()}</span>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
