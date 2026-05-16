"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef, useCallback } from "react"
import {
  Search, MoreVertical, Edit, Trash2, Play,
  Copy, X, CheckCircle2, AlertCircle, Loader2,
  RefreshCw, Film, Clock, HardDrive, ExternalLink,
  Check, User, Calendar, ChevronUp, ChevronDown,
  ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight,
} from "lucide-react"

// ─── Types ────────────────────────────────────────────────────────────────────

interface VideoSession {
  id: string
  title: string
  stream_url: string | null
  download_url: string | null
  all_stream_urls: Record<string, string> | null
  poster: string | null
  size: string | null
  duration: string | null
  quality: string | null
  channel_url: string | null
  user_telegram_id: string | null
  expires_at: string
  created_at: string
  chat_id?: number | null
}

interface Stats {
  total: number
  active: number
  expired: number
  today_created: number
  unique_users: number
}

interface ApiResponse {
  ok: boolean
  sessions: VideoSession[]
  count: number
  page: number
  limit: number
  total_pages: number
  stats: Stats
  error?: string
}

type FilterType = "all" | "active" | "expired" | "today"
type SortField  = "created_at" | "expires_at" | "title" | "user_telegram_id" | "size"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}
function fmtTime(s: string) {
  return new Date(s).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
}
function isExpired(s: string) {
  return new Date(s) < new Date()
}
function timeLeft(s: string) {
  const diff = new Date(s).getTime() - Date.now()
  if (diff <= 0) return "Expired"
  const h = Math.floor(diff / 3_600_000)
  const m = Math.floor((diff % 3_600_000) / 60_000)
  if (h > 24) return `${Math.floor(h / 24)}d left`
  if (h > 0)  return `${h}h ${m}m left`
  return `${m}m left`
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType; label: string; value: number | string; color: string
}) {
  return (
    <div className="bg-card border border-border/50 rounded-sm p-3">
      <div className="flex items-center gap-1.5 mb-1.5">
        <Icon className={`w-3.5 h-3.5 ${color}`} />
        <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className="text-xl font-bold text-foreground">{value}</p>
    </div>
  )
}

// ─── Expiry Badge ─────────────────────────────────────────────────────────────

function ExpiryBadge({ expires_at }: { expires_at: string }) {
  const expired = isExpired(expires_at)
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm text-[10px] font-medium ${
      expired
        ? "bg-red-500/15 text-red-400 border border-red-500/20"
        : "bg-green-500/15 text-green-400 border border-green-500/20"
    }`}>
      {expired ? "Expired" : timeLeft(expires_at)}
    </span>
  )
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="border-b border-border/30">
      <td className="p-2"><div className="w-4 h-4 bg-muted/40 rounded-sm animate-pulse" /></td>
      <td className="p-2">
        <div className="flex items-center gap-2">
          <div className="w-16 h-10 bg-muted/40 rounded-sm animate-pulse flex-shrink-0" />
          <div className="space-y-1.5">
            <div className="w-40 h-3 bg-muted/40 rounded-sm animate-pulse" />
            <div className="w-24 h-2.5 bg-muted/40 rounded-sm animate-pulse" />
          </div>
        </div>
      </td>
      {[1, 2, 3, 4].map(i => (
        <td key={i} className="p-2 hidden sm:table-cell">
          <div className="w-16 h-3 bg-muted/40 rounded-sm animate-pulse" />
        </td>
      ))}
      <td className="p-2"><div className="w-6 h-6 bg-muted/40 rounded-sm animate-pulse" /></td>
    </tr>
  )
}

// ─── Sort Icon ────────────────────────────────────────────────────────────────

function SortIcon({ field, current, dir }: { field: string; current: string; dir: "asc" | "desc" }) {
  if (field !== current) return <ChevronDown className="w-3 h-3 text-muted-foreground/30 inline ml-0.5" />
  return dir === "asc"
    ? <ChevronUp className="w-3 h-3 text-primary inline ml-0.5" />
    : <ChevronDown className="w-3 h-3 text-primary inline ml-0.5" />
}

// ─── Ellipsis Popup ───────────────────────────────────────────────────────────

interface PopupProps {
  session: VideoSession
  onEdit: (s: VideoSession) => void
  onDelete: (s: VideoSession) => void
}
function EllipsisPopup({ session, onEdit, onDelete }: PopupProps) {
  const [open, setOpen]     = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  const copyId = async () => {
    await navigator.clipboard.writeText(session.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
    setOpen(false)
  }

  const items = [
    {
      label: "Edit",
      icon: Edit,
      color: "text-blue-400",
      action: () => { onEdit(session); setOpen(false) },
    },
    {
      label: "Preview Stream",
      icon: Play,
      color: "text-green-400",
      action: () => { if (session.stream_url) window.open(session.stream_url, "_blank"); setOpen(false) },
      disabled: !session.stream_url,
    },
    {
      label: "Open Download",
      icon: ExternalLink,
      color: "text-cyan-400",
      action: () => { if (session.download_url) window.open(session.download_url, "_blank"); setOpen(false) },
      disabled: !session.download_url,
    },
    {
      label: copied ? "Copied!" : "Copy Session ID",
      icon: copied ? Check : Copy,
      color: copied ? "text-green-400" : "text-muted-foreground",
      action: copyId,
    },
    { divider: true },
    {
      label: "Delete",
      icon: Trash2,
      color: "text-destructive",
      action: () => { onDelete(session); setOpen(false) },
    },
  ]

  return (
    <div ref={ref} className="relative">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v) }}
        className="p-1 hover:bg-accent rounded-sm transition-colors"
      >
        <MoreVertical className="w-4 h-4 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full mt-1 w-44 bg-card border border-border/60 rounded-sm shadow-2xl z-[9999] py-1"
            style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(168,85,247,0.08)" }}
          >
            {items.map((item, i) =>
              "divider" in item ? (
                <div key={i} className="my-1 border-t border-border/40" />
              ) : (
                <button
                  key={i}
                  onClick={item.action}
                  disabled={"disabled" in item ? item.disabled : false}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <item.icon className={`w-3.5 h-3.5 flex-shrink-0 ${item.color}`} />
                  <span className={item.color}>{item.label}</span>
                </button>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Edit Drawer ──────────────────────────────────────────────────────────────

interface EditDrawerProps {
  session: VideoSession
  onClose: () => void
  onSaved: (updated: VideoSession) => void
}
function EditDrawer({ session, onClose, onSaved }: EditDrawerProps) {
  const [form, setForm] = useState({
    title:        session.title,
    quality:      session.quality ?? "",
    duration:     session.duration ?? "",
    size:         session.size ?? "",
    stream_url:   session.stream_url ?? "",
    download_url: session.download_url ?? "",
    poster:       session.poster ?? "",
    channel_url:  session.channel_url ?? "",
    expires_at:   session.expires_at
      ? new Date(session.expires_at).toISOString().slice(0, 16)
      : "",
  })
  const [loading, setLoading] = useState(false)
  const [copied,  setCopied]  = useState(false)

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    setLoading(true)
    try {
      const body = {
        title:        form.title,
        quality:      form.quality || null,
        duration:     form.duration || null,
        size:         form.size || null,
        stream_url:   form.stream_url || null,
        download_url: form.download_url || null,
        poster:       form.poster || null,
        channel_url:  form.channel_url || null,
        expires_at:   form.expires_at ? new Date(form.expires_at).toISOString() : null,
      }
      const res  = await fetch(`/api/video-sessions?id=${session.id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      })
      const json = await res.json()
      if (!json.ok) throw new Error(json.error)
      onSaved({ ...session, ...body })
    } catch {
      // silently fail — parent handles toast
    } finally {
      setLoading(false)
    }
  }

  const copyId = async () => {
    await navigator.clipboard.writeText(session.id)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const fields: { key: string; label: string; type?: string; placeholder?: string }[] = [
    { key: "title",        label: "Title",        placeholder: "Video title" },
    { key: "quality",      label: "Quality",      placeholder: "e.g. 1080p" },
    { key: "duration",     label: "Duration",     placeholder: "e.g. 1:23:45" },
    { key: "size",         label: "Size",         placeholder: "e.g. 1.2 GB" },
    { key: "stream_url",   label: "Stream URL",   placeholder: "https://..." },
    { key: "download_url", label: "Download URL", placeholder: "https://..." },
    { key: "poster",       label: "Poster URL",   placeholder: "https://..." },
    { key: "channel_url",  label: "Channel URL",  placeholder: "https://..." },
    { key: "expires_at",   label: "Expires At",   type: "datetime-local" },
  ]

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-background/70 backdrop-blur-sm">
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 26, stiffness: 260 }}
        className="w-full max-w-sm bg-card border-l border-border/60 shadow-2xl flex flex-col h-full"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-border/50">
          <div>
            <p className="text-sm font-semibold text-foreground">Edit Session</p>
            <div className="flex items-center gap-1 mt-0.5">
              <p className="text-[10px] text-muted-foreground font-mono truncate max-w-[140px]">{session.id}</p>
              <button onClick={copyId} className="p-0.5 hover:bg-accent rounded-sm transition-colors">
                {copied ? <Check className="w-2.5 h-2.5 text-green-400" /> : <Copy className="w-2.5 h-2.5 text-muted-foreground" />}
              </button>
            </div>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {fields.map(f => (
            <div key={f.key} className="space-y-1">
              <label className="text-[10px] text-muted-foreground font-medium uppercase tracking-wide">{f.label}</label>
              <input
                type={f.type ?? "text"}
                value={form[f.key as keyof typeof form]}
                onChange={e => set(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="w-full h-8 px-2.5 bg-background border border-border/60 rounded-sm text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/40"
              />
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-3 border-t border-border/50">
          <button onClick={onClose} className="h-8 px-3 text-xs bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-sm text-foreground transition-colors">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={loading}
            className="h-8 px-4 text-xs bg-primary hover:bg-primary/90 rounded-sm text-primary-foreground flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

interface DeleteModalProps {
  session: VideoSession
  onClose: () => void
  onDeleted: () => void
}
function DeleteModal({ session, onClose, onDeleted }: DeleteModalProps) {
  const [loading, setLoading] = useState(false)

  const confirm = async () => {
    setLoading(true)
    await fetch(`/api/video-sessions?ids=${session.id}`, { method: "DELETE" })
    setLoading(false)
    onDeleted()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-sm bg-card border border-destructive/30 rounded-sm shadow-2xl"
      >
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-destructive/10 rounded-sm">
              <Trash2 className="w-4 h-4 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Delete Session</p>
              <p className="text-[10px] text-muted-foreground">This action cannot be undone</p>
            </div>
          </div>
          <div className="p-2 bg-muted/30 rounded-sm border border-border/40">
            <p className="text-xs text-foreground font-medium line-clamp-2">{session.title}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{session.id}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-3 border-t border-border/50">
          <button onClick={onClose} className="h-7 px-3 text-xs bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-sm text-foreground transition-colors">Cancel</button>
          <button
            onClick={confirm}
            disabled={loading}
            className="h-7 px-3 text-xs bg-destructive hover:bg-destructive/90 rounded-sm text-white flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Bulk Delete Confirm ──────────────────────────────────────────────────────

function BulkDeleteConfirm({ count, onClose, onConfirm, loading }: {
  count: number; onClose: () => void; onConfirm: () => void; loading: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-sm bg-card border border-destructive/30 rounded-sm shadow-2xl p-4 space-y-4"
      >
        <div className="flex items-center gap-2">
          <div className="p-2 bg-destructive/10 rounded-sm"><Trash2 className="w-4 h-4 text-destructive" /></div>
          <div>
            <p className="text-sm font-semibold text-foreground">Delete {count} sessions?</p>
            <p className="text-[10px] text-muted-foreground">This action cannot be undone</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button onClick={onClose} className="h-7 px-3 text-xs bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-sm text-foreground transition-colors">Cancel</button>
          <button onClick={onConfirm} disabled={loading} className="h-7 px-3 text-xs bg-destructive hover:bg-destructive/90 rounded-sm text-white flex items-center gap-1.5 disabled:opacity-60">
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            {loading ? "Deleting..." : "Delete All"}
          </button>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, totalPages, onPage }: {
  page: number; totalPages: number; onPage: (p: number) => void
}) {
  const pages: (number | "...")[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push("...")
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push("...")
    pages.push(totalPages)
  }

  return (
    <div className="flex items-center gap-1">
      <button onClick={() => onPage(1)} disabled={page === 1} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronsLeft className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => onPage(page - 1)} disabled={page === 1} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
      {pages.map((p, i) =>
        p === "..." ? (
          <span key={`e${i}`} className="px-1 text-xs text-muted-foreground">…</span>
        ) : (
          <button
            key={p}
            onClick={() => onPage(p as number)}
            className={`w-7 h-7 text-xs rounded-sm transition-colors ${
              page === p ? "bg-primary text-primary-foreground" : "hover:bg-accent text-foreground"
            }`}
          >
            {p}
          </button>
        )
      )}
      <button onClick={() => onPage(page + 1)} disabled={page === totalPages} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
      <button onClick={() => onPage(totalPages)} disabled={page === totalPages} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
        <ChevronsRight className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const FILTER_LABELS: { key: FilterType; label: string }[] = [
  { key: "all",     label: "All" },
  { key: "active",  label: "Active" },
  { key: "expired", label: "Expired" },
  { key: "today",   label: "Today" },
]

const PER_PAGE_OPTIONS = [10, 25, 50, 100]

export default function ConvertedVideosPage() {
  const [sessions, setSessions]             = useState<VideoSession[]>([])
  const [stats, setStats]                   = useState<Stats>({ total: 0, active: 0, expired: 0, today_created: 0, unique_users: 0 })
  const [totalCount, setTotalCount]         = useState(0)
  const [totalPages, setTotalPages]         = useState(1)
  const [loading, setLoading]               = useState(true)

  const [search, setSearch]                 = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filter, setFilter]                 = useState<FilterType>("all")
  const [sortField, setSortField]           = useState<SortField>("created_at")
  const [sortDir, setSortDir]               = useState<"asc" | "desc">("desc")
  const [page, setPage]                     = useState(1)
  const [perPage, setPerPage]               = useState(25)

  const [selected, setSelected]             = useState<string[]>([])
  const [editSession, setEditSession]       = useState<VideoSession | null>(null)
  const [deleteSession, setDeleteSession]   = useState<VideoSession | null>(null)
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)
  const [bulkDeleting, setBulkDeleting]     = useState(false)
  const [toast, setToast]                   = useState<{ msg: string; type: "success" | "error" } | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [search])

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page:   String(page),
        limit:  String(perPage),
        sort:   sortField,
        dir:    sortDir,
        filter,
        search: debouncedSearch,
      })
      const res  = await fetch(`/api/video-sessions?${params}`)
      const json = await res.json() as ApiResponse
      if (!json.ok) throw new Error(json.error ?? "Failed to load sessions")
      setSessions(json.sessions)
      setStats(json.stats)
      setTotalCount(json.count)
      setTotalPages(json.total_pages)
      setSelected([])
    } catch (e: unknown) {
      showToast((e as Error).message, "error")
    } finally {
      setLoading(false)
    }
  }, [page, perPage, sortField, sortDir, filter, debouncedSearch])

  useEffect(() => { loadData() }, [loadData])

  // Sort toggle
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDir("desc")
    }
    setPage(1)
  }

  // Select
  const toggleSelect = (id: string) =>
    setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const selectAll = () =>
    setSelected(selected.length === sessions.length ? [] : sessions.map(s => s.id))

  // Bulk delete
  const handleBulkDelete = async () => {
    setBulkDeleting(true)
    await fetch(`/api/video-sessions?ids=${selected.join(",")}`, { method: "DELETE" })
    setBulkDeleting(false)
    setShowBulkConfirm(false)
    showToast(`${selected.length} sessions deleted`)
    loadData()
  }

  const handleDeleted = () => {
    setDeleteSession(null)
    showToast("Session deleted")
    loadData()
  }

  const handleSaved = (updated: VideoSession) => {
    setSessions(p => p.map(s => s.id === updated.id ? updated : s))
    setEditSession(null)
    showToast("Session updated")
  }

  const from = (page - 1) * perPage + 1
  const to   = Math.min(page * perPage, totalCount)

  const statCards = [
    { icon: Film,         label: "Total Sessions",  value: stats.total,         color: "text-primary" },
    { icon: CheckCircle2, label: "Active",           value: stats.active,        color: "text-green-400" },
    { icon: X,            label: "Expired",          value: stats.expired,       color: "text-red-400" },
    { icon: Calendar,     label: "Today Created",    value: stats.today_created, color: "text-amber-400" },
    { icon: User,         label: "Unique Users",     value: stats.unique_users,  color: "text-purple-400" },
  ]

  return (
    <div className="p-2 sm:p-4 space-y-3 max-w-full overflow-x-hidden">

      {/* ── Stats ──────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {statCards.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      {/* ── Toolbar ────────────────────────────────────────────────────────── */}
      <div className="bg-card border border-border/50 rounded-sm p-2 space-y-2">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            placeholder="Search by title, session ID, user ID..."
            className="w-full h-8 pl-8 pr-3 bg-background border border-border/60 rounded-sm text-xs text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-1 focus:ring-primary/40"
          />
          {search && (
            <button onClick={() => { setSearch(""); setPage(1) }} className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 hover:bg-accent rounded-sm">
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Filter tabs + actions row */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 flex-wrap">
            {FILTER_LABELS.map(f => (
              <button
                key={f.key}
                onClick={() => { setFilter(f.key); setPage(1) }}
                className={`h-6 px-2.5 text-[10px] font-medium rounded-sm transition-colors ${
                  filter === f.key
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted/40 text-muted-foreground hover:bg-muted/70 border border-border/40"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            {selected.length > 0 && (
              <button
                onClick={() => setShowBulkConfirm(true)}
                className="h-7 px-2.5 text-[10px] bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 text-destructive rounded-sm flex items-center gap-1.5 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                Delete {selected.length}
              </button>
            )}
            <button
              onClick={loadData}
              className="p-1.5 hover:bg-accent rounded-sm transition-colors border border-border/50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-muted-foreground ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <div className="bg-card border border-border/50 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/50 bg-muted/20">
                <th className="p-2 w-8 text-left">
                  <input
                    type="checkbox"
                    checked={selected.length === sessions.length && sessions.length > 0}
                    onChange={selectAll}
                    className="w-3.5 h-3.5 accent-primary"
                  />
                </th>
                <th
                  className="p-2 text-left text-muted-foreground font-medium cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("title")}
                >
                  Video <SortIcon field="title" current={sortField} dir={sortDir} />
                </th>
                <th
                  className="p-2 text-left text-muted-foreground font-medium hidden sm:table-cell cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("user_telegram_id")}
                >
                  User ID <SortIcon field="user_telegram_id" current={sortField} dir={sortDir} />
                </th>
                <th className="p-2 text-left text-muted-foreground font-medium hidden md:table-cell">
                  Info
                </th>
                <th
                  className="p-2 text-left text-muted-foreground font-medium hidden sm:table-cell cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("expires_at")}
                >
                  Status <SortIcon field="expires_at" current={sortField} dir={sortDir} />
                </th>
                <th
                  className="p-2 text-left text-muted-foreground font-medium hidden md:table-cell cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("created_at")}
                >
                  Created <SortIcon field="created_at" current={sortField} dir={sortDir} />
                </th>
                <th className="p-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => <SkeletonRow key={i} />)
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <Film className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">No converted video sessions found</p>
                    {(search || filter !== "all") && (
                      <button
                        onClick={() => { setSearch(""); setFilter("all"); setPage(1) }}
                        className="mt-2 text-[11px] text-primary hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                sessions.map(session => (
                  <tr
                    key={session.id}
                    className={`border-b border-border/30 hover:bg-muted/10 transition-colors ${
                      selected.includes(session.id) ? "bg-primary/5" : ""
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(session.id)}
                        onChange={() => toggleSelect(session.id)}
                        className="w-3.5 h-3.5 accent-primary"
                      />
                    </td>

                    {/* Video thumbnail + title */}
                    <td className="p-2 max-w-[180px]">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-10 bg-muted/40 rounded-sm overflow-hidden flex-shrink-0 relative">
                          {session.poster ? (
                            <img src={session.poster} alt={session.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Film className="w-4 h-4 text-muted-foreground/30" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-foreground leading-snug line-clamp-2">{session.title}</p>
                          <p className="text-[9px] text-muted-foreground font-mono truncate mt-0.5">{session.id.slice(0, 12)}…</p>
                        </div>
                      </div>
                    </td>

                    {/* User ID */}
                    <td className="p-2 hidden sm:table-cell">
                      {session.user_telegram_id ? (
                        <span className="font-mono text-[10px] text-muted-foreground bg-muted/30 px-1.5 py-0.5 rounded-sm">
                          {session.user_telegram_id}
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground/30">—</span>
                      )}
                    </td>

                    {/* Info badges */}
                    <td className="p-2 hidden md:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {session.quality && (
                          <span className="text-[9px] px-1 py-0.5 rounded-sm bg-purple-500/10 text-purple-400 border border-purple-500/15">
                            {session.quality}
                          </span>
                        )}
                        {session.duration && (
                          <span className="flex items-center gap-0.5 text-[9px] px-1 py-0.5 rounded-sm bg-muted/30 text-muted-foreground">
                            <Clock className="w-2.5 h-2.5" />{session.duration}
                          </span>
                        )}
                        {session.size && (
                          <span className="flex items-center gap-0.5 text-[9px] px-1 py-0.5 rounded-sm bg-muted/30 text-muted-foreground">
                            <HardDrive className="w-2.5 h-2.5" />{session.size}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="p-2 hidden sm:table-cell">
                      <ExpiryBadge expires_at={session.expires_at} />
                    </td>

                    {/* Created */}
                    <td className="p-2 hidden md:table-cell">
                      <div>
                        <p className="text-[10px] text-foreground">{fmtDate(session.created_at)}</p>
                        <p className="text-[9px] text-muted-foreground">{fmtTime(session.created_at)}</p>
                      </div>
                    </td>

                    {/* Actions */}
                    <td className="p-2">
                      <EllipsisPopup
                        session={session}
                        onEdit={setEditSession}
                        onDelete={setDeleteSession}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination bar ──────────────────────────────────────────────── */}
        {!loading && totalCount > 0 && (
          <div className="flex items-center justify-between px-3 py-2 border-t border-border/40 gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">
                {from}–{to} of {totalCount}
              </span>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground">Rows:</span>
                <select
                  value={perPage}
                  onChange={e => { setPerPage(Number(e.target.value)); setPage(1) }}
                  className="h-6 px-1 bg-background border border-border/60 rounded-sm text-[10px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40"
                >
                  {PER_PAGE_OPTIONS.map(n => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
            </div>
            <Pagination page={page} totalPages={totalPages} onPage={setPage} />
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {editSession && (
          <EditDrawer
            key="edit"
            session={editSession}
            onClose={() => setEditSession(null)}
            onSaved={handleSaved}
          />
        )}
        {deleteSession && (
          <DeleteModal
            key="delete"
            session={deleteSession}
            onClose={() => setDeleteSession(null)}
            onDeleted={handleDeleted}
          />
        )}
        {showBulkConfirm && (
          <BulkDeleteConfirm
            key="bulk"
            count={selected.length}
            onClose={() => setShowBulkConfirm(false)}
            onConfirm={handleBulkDelete}
            loading={bulkDeleting}
          />
        )}
      </AnimatePresence>

      {/* ── Toast ──────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 px-4 py-2.5 rounded-sm shadow-2xl border text-xs font-medium ${
              toast.type === "error"
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : "bg-green-500/10 border-green-500/30 text-green-400"
            }`}
          >
            {toast.type === "error"
              ? <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              : <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
