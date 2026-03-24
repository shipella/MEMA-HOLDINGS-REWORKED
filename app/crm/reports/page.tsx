"use client"

import { redirect } from "next/navigation"
import { useEffect, useState } from "react"
import { BarChart3, TrendingUp, Users, Target, FileText, AlertCircle, CheckCircle, XCircle } from "lucide-react"

export default function ReportsPage() {
  const [stats, setStats] = useState({
    convertedLeads: 0,
    pendingCredit: 0,
    vAccounts: 0,
    totalOpportunities: 0,
    wonOpportunities: 0,
    lostOpportunities: 0,
  })

  const statCards = [
    { label: "Converted Leads", value: stats.convertedLeads, icon: CheckCircle, color: "bg-green-500" },
    { label: "Pending Credit", value: stats.pendingCredit, icon: AlertCircle, color: "bg-yellow-500" },
    { label: "V-Accounts", value: stats.vAccounts, icon: FileText, color: "bg-blue-500" },
    { label: "Total Opportunities", value: stats.totalOpportunities, icon: Target, color: "bg-purple-500" },
    { label: "Won", value: stats.wonOpportunities, icon: TrendingUp, color: "bg-green-500" },
    { label: "Lost", value: stats.lostOpportunities, icon: XCircle, color: "bg-red-500" },
  ]

  return (
    <div className="mt-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className="rounded-xl border border-border bg-card p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <div className={`p-2 rounded-lg ${color} bg-opacity-10`}>
                <Icon className={`h-5 w-5 ${color.replace("bg-", "text-")}`} />
              </div>
            </div>
            <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Performance Overview</h2>
        <div className="h-64 flex items-center justify-center text-muted-foreground">
          <div className="text-center">
            <BarChart3 className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <p>Charts and analytics will appear here</p>
            <p className="text-sm">Connect database to view real-time reports</p>
          </div>
        </div>
      </div>
    </div>
  )
}
