"use client"

import { useState, useRef } from "react"
import { toast } from "sonner"
import { Briefcase, Upload } from "lucide-react"
import * as XLSX from "xlsx"

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<any[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const data = await file.arrayBuffer()
      const workbook = XLSX.read(data)
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const json = XLSX.utils.sheet_to_json(sheet)

      const newAccounts = json.map((row: any, i: number) => ({
        id: Date.now() + i,
        vodacomAccount: row.VAccount || row["V-Account"] || row.vaccount || "",
        clientName: row.Name || row.name || "",
        phone: row.Phone || row.phone || "",
        createdAt: new Date().toISOString(),
      })).filter((a: any) => a.vodacomAccount)

      setAccounts((prev) => [...newAccounts, ...prev])
      toast.success(`Imported ${newAccounts.length} V-Accounts`)
    } catch {
      toast.error("Failed to read file")
    }
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleExcelUpload}
          className="hidden"
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          Upload V-Accounts (Excel)
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        {accounts.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Briefcase className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="mb-2">No V-Accounts yet.</p>
            <p className="text-sm">Upload Vodacom account numbers (format: V0XXXXXX)</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-foreground">V-Account #</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Client Name</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Phone</th>
                <th className="px-4 py-3 text-left font-medium text-foreground">Date Added</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((acc) => (
                <tr key={acc.id} className="border-b border-border/50 hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono">{acc.vodacomAccount}</td>
                  <td className="px-4 py-3">{acc.clientName}</td>
                  <td className="px-4 py-3">{acc.phone}</td>
                  <td className="px-4 py-3">{new Date(acc.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
