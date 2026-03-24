"use client"

import { useState } from "react"
import { toast } from "sonner"
import { BookOpen, Upload, FileText, Download, Trash2 } from "lucide-react"

export default function KnowledgePage() {
  const [documents, setDocuments] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "General",
    file: null as File | null,
  })

  const categories = ["General", "Product Training", "Package Updates", "Flyers", "Sales Materials"]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const newDoc = {
      id: Date.now(),
      title: form.title,
      description: form.description,
      category: form.category,
      fileName: form.file?.name,
      createdAt: new Date().toISOString(),
    }
    setDocuments((prev) => [newDoc, ...prev])
    setShowForm(false)
    setForm({ title: "", description: "", category: "General", file: null })
    toast.success("Document uploaded successfully")
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-3 mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {showForm ? "Cancel" : "Upload Document"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="mb-6 rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-foreground">Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                rows={2}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground">File</label>
              <input
                type="file"
                onChange={(e) => setForm((f) => ({ ...f, file: e.target.files?.[0] || null }))}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="mt-4">
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Upload
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-border">
        {documents.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="mb-2">No documents yet.</p>
            <p className="text-sm">Upload flyers, package updates, and training materials.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {documents.map((doc) => (
              <div key={doc.id} className="p-4 flex items-center justify-between hover:bg-muted/30">
                <div className="flex items-center gap-3">
                  <FileText className="h-8 w-8 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">{doc.title}</p>
                    <p className="text-sm text-muted-foreground">
                      {doc.category} • {doc.fileName}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 hover:bg-secondary rounded">
                    <Download className="h-4 w-4" />
                  </button>
                  <button className="p-2 hover:bg-destructive/10 text-destructive rounded">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
