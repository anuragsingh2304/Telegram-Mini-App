"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef, useCallback } from "react"
import { createPortal } from "react-dom"
import { GlowButton } from "@/components/glow-button"
import {
  Search, MoreVertical, Edit, Trash2, Play,
  Copy, X, CheckCircle2, AlertCircle, Loader2,
  RefreshCw, Film, Clock, HardDrive, ExternalLink,
  Check, User, Grid3X3, List, ChevronDown,
  ChevronsLeft, ChevronsRight, ChevronLeft, ChevronRight,
  Download, Timer, Users, Clapperboard, Link2,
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
  bot_message_ids?: number[] | null
  views: number
}

interface Stats {
  total: number
  active: number
  expired: number
  today_created: number
  unique_users: number
  total_views: number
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
type ViewMode   = "table" | "grid"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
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

// ─── Expiry Badge ─────────────────────────────────────────────────────────────

function ExpiryBadge({ expires_at }: { expires_at: string }) {
  const expired = isExpired(expires_at)
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-medium ${
      expired
        ? "bg-red-500/15 text-red-400 border border-red-500/20"
        : "bg-green-500/15 text-green-400 border border-green-500/20"
    }`}>
      {expired ? "Expired" : timeLeft(expires_at)}
    </span>
  )
}

// ─── Skeleton Row ─────────────────────────────────────────────────────────────

function SkeletonRow() {
  return (
    <tr className="border-b border-border/30">
      <td className="p-2"><div className="w-4 h-4 bg-muted/40 rounded-sm animate-pulse" /></td>
      <td className="p-2">
        <div className="flex items-center gap-2">
          <div className="w-16 h-9 bg-muted/40 rounded-sm animate-pulse flex-shrink-0" />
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

// ─── Ellipsis Popup (portal-based to escape table overflow clipping) ──────────

function EllipsisPopup({
  session, onEdit, onDelete,
}: {
  session: VideoSession
  onEdit:  (s: VideoSession) => void
  onDelete:(s: VideoSession) => void
}) {
  const [open,   setOpen]   = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ top: 0, left: 0 })

  useEffect(() => { setMounted(true) }, [])

  const openMenu = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!btnRef.current) return
    const r = btnRef.current.getBoundingClientRect()
    const popW = 208
    const left = Math.min(r.right - popW, window.innerWidth - popW - 8)
    setPos({ top: r.bottom + 4, left: Math.max(8, left) })
    setOpen(v => !v)
  }

  useEffect(() => {
    if (!open) return
    const handle = (e: MouseEvent) => {
      const btn = btnRef.current
      const target = e.target as Node
      if (btn && btn.contains(target)) return
      setOpen(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 1500)
  }

  const menu = (
    <div
      style={{ position: "fixed", top: pos.top, left: pos.left, zIndex: 9999, width: 208 }}
      className="bg-card border border-border/60 rounded-sm shadow-2xl py-1"
      onMouseDown={e => e.stopPropagation()}
    >
      <div className="px-3 py-1.5 border-b border-border/30 mb-1">
        <p className="text-[10px] font-medium text-foreground truncate">{session.title}</p>
        <p className="text-[10px] text-muted-foreground font-mono">{session.id.slice(0, 16)}…</p>
      </div>

      <button onClick={() => { onEdit(session); setOpen(false) }}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
        <Edit className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
        <span className="text-blue-400">Edit Session</span>
      </button>

      {session.stream_url && (
        <button onClick={() => { window.open(session.stream_url!, "_blank"); setOpen(false) }}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
          <Play className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
          <span className="text-green-400">Watch Stream</span>
        </button>
      )}

      {session.download_url && (
        <button onClick={() => { window.open(session.download_url!, "_blank"); setOpen(false) }}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
          <Download className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
          <span className="text-cyan-400">Download Video</span>
        </button>
      )}

      {session.channel_url && (
        <button onClick={() => { window.open(session.channel_url!, "_blank"); setOpen(false) }}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
          <ExternalLink className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
          <span className="text-orange-400">View Original URL</span>
        </button>
      )}

      <div className="my-1 border-t border-border/30" />

      {session.stream_url && (
        <button onClick={() => copy(session.stream_url!, "stream")}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
          {copied === "stream" ? <Check className="w-3.5 h-3.5 text-green-400 flex-shrink-0" /> : <Link2 className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
          <span className={copied === "stream" ? "text-green-400" : "text-muted-foreground"}>
            {copied === "stream" ? "Copied!" : "Copy Stream URL"}
          </span>
        </button>
      )}

      {session.download_url && (
        <button onClick={() => copy(session.download_url!, "dl")}
          className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
          {copied === "dl" ? <Check className="w-3.5 h-3.5 text-green-400 flex-shrink-0" /> : <Link2 className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
          <span className={copied === "dl" ? "text-green-400" : "text-muted-foreground"}>
            {copied === "dl" ? "Copied!" : "Copy Download URL"}
          </span>
        </button>
      )}

      <button onClick={() => copy(session.id, "id")}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
        {copied === "id" ? <Check className="w-3.5 h-3.5 text-green-400 flex-shrink-0" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />}
        <span className={copied === "id" ? "text-green-400" : "text-muted-foreground"}>
          {copied === "id" ? "Copied!" : "Copy Session ID"}
        </span>
      </button>

      <div className="my-1 border-t border-border/30" />

      <button onClick={() => { onDelete(session); setOpen(false) }}
        className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors">
        <Trash2 className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
        <span className="text-destructive">Delete Session</span>
      </button>
    </div>
  )

  return (
    <>
      <button ref={btnRef} onClick={openMenu} className="p-1 hover:bg-accent rounded-sm transition-colors">
        <MoreVertical className="w-4 h-4 text-muted-foreground" />
      </button>
      {mounted && open ? createPortal(menu, document.body) : null}
    </>
  )
}

// ─── Edit Modal ───────────────────────────────────────────────────────────────

function EditModal({ session, onClose, onSaved }: { session: VideoSession; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    title:        session.title ?? "",
    quality:      session.quality ?? "",
    duration:     session.duration ?? "",
    size:         session.size ?? "",
    stream_url:   session.stream_url ?? "",
    download_url: session.download_url ?? "",
    poster:       session.poster ?? "",
    channel_url:  session.channel_url ?? "",
    expires_at:   session.expires_at ? session.expires_at.slice(0, 16) : "",
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.title.trim()) { setError("Title is required"); return }
    setSaving(true); setError(null)
    const res = await fetch(`/api/video-sessions?id=${session.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title:        form.title.trim(),
        quality:      form.quality.trim() || null,
        duration:     form.duration.trim() || null,
        size:         form.size.trim() || null,
        stream_url:   form.stream_url.trim() || null,
        download_url: form.download_url.trim() || null,
        poster:       form.poster.trim() || null,
        channel_url:  form.channel_url.trim() || null,
        expires_at:   form.expires_at ? new Date(form.expires_at).toISOString() : null,
      }),
    })
    const json = await res.json()
    setSaving(false)
    if (!json.ok) { setError(json.error ?? "Save failed"); return }
    onSaved()
  }

  const inputCls = "w-full h-8 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
  const labelCls = "block text-[10px] font-medium text-muted-foreground mb-1"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-md bg-card border border-border/60 rounded-sm shadow-2xl"
        style={{ boxShadow: "0 0 0 1px rgba(168,85,247,0.15), 0 24px 48px rgba(0,0,0,0.5)" }}
      >
        <div className="flex items-center justify-between p-2 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Edit Session</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>
        <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded-sm">
              <AlertCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}
          {/* Session ID read-only */}
          <div>
            <label className={labelCls}>Session ID (read-only)</label>
            <div className="flex gap-1">
              <input readOnly value={session.id} className={`${inputCls} font-mono text-[10px] opacity-60 flex-1`} />
              <button onClick={() => navigator.clipboard.writeText(session.id)} className="px-2 h-8 border border-border/50 rounded-sm hover:bg-accent transition-colors">
                <Copy className="w-3 h-3 text-muted-foreground" />
              </button>
            </div>
          </div>
          {form.poster && (
            <div className="relative w-full aspect-video rounded-sm overflow-hidden border border-border/40">
              <img src={form.poster} alt="" className="w-full h-full object-cover" />
            </div>
          )}
          <div>
            <label className={labelCls}>Title *</label>
            <input className={inputCls} value={form.title} onChange={e => set("title", e.target.value)} placeholder="Video title" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Quality</label>
              <input className={inputCls} value={form.quality} onChange={e => set("quality", e.target.value)} placeholder="1080p" />
            </div>
            <div>
              <label className={labelCls}>Duration</label>
              <input className={inputCls} value={form.duration} onChange={e => set("duration", e.target.value)} placeholder="1:23:45" />
            </div>
            <div>
              <label className={labelCls}>Size</label>
              <input className={inputCls} value={form.size} onChange={e => set("size", e.target.value)} placeholder="1.2 GB" />
            </div>
          </div>
          <div>
            <label className={labelCls}>Expires At</label>
            <input type="datetime-local" className={inputCls} value={form.expires_at} onChange={e => set("expires_at", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Stream URL</label>
            <div className="relative">
              <Play className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.stream_url} onChange={e => set("stream_url", e.target.value)} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className={labelCls}>Download URL</label>
            <div className="relative">
              <Download className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.download_url} onChange={e => set("download_url", e.target.value)} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className={labelCls}>Poster URL</label>
            <div className="relative">
              <ExternalLink className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.poster} onChange={e => set("poster", e.target.value)} placeholder="https://..." />
            </div>
          </div>
          <div>
            <label className={labelCls}>Channel / Source URL</label>
            <div className="relative">
              <ExternalLink className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.channel_url} onChange={e => set("channel_url", e.target.value)} placeholder="https://t.me/..." />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 p-2 border-t border-border/50">
          <button onClick={onClose} className="h-7 px-3 text-xs bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-sm text-foreground transition-colors">
            Cancel
          </button>
          <GlowButton size="sm" onClick={save} disabled={saving}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            {saving ? "Saving..." : "Save Changes"}
          </GlowButton>
        </div>
      </motion.div>
    </div>
  )
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

function DeleteModal({ session, onClose, onDeleted }: { session: VideoSession; onClose: () => void; onDeleted: () => void }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/video-sessions?ids=${session.id}`, { method: "DELETE" })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Delete failed")
        setLoading(false)
        return
      }
      onDeleted()
    } catch {
      setError("Network error — please try again")
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-background/80 backdrop-blur-sm">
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
          <p className="text-xs text-muted-foreground">This session record will be permanently removed from the database.</p>
          {error && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> {error}
            </p>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 p-2 border-t border-border/50">
          <button onClick={onClose} className="h-7 px-3 text-xs bg-muted/40 hover:bg-muted/60 border border-border/50 rounded-sm text-foreground transition-colors">
            Cancel
          </button>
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

// ─── Sort Header ──────────────────────────────────────────────────────────────

function SortTh({ label, field, sort, dir, onSort, className }: {
  label: string; field: SortField; sort: SortField; dir: "asc" | "desc"
  onSort: (f: SortField) => void; className?: string
}) {
  const active = sort === field
  return (
    <th
      className={`text-left p-2 font-medium text-muted-foreground cursor-pointer hover:text-foreground select-none ${className ?? ""}`}
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        <span className="text-[10px] opacity-50">
          {active ? (dir === "asc" ? "↑" : "↓") : "↕"}
        </span>
      </div>
    </th>
  )
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function Pagination({ page, total_pages, count, limit, onPage, onLimit }: {
  page: number; total_pages: number; count: number; limit: number
  onPage: (p: number) => void; onLimit: (l: number) => void
}) {
  const from = (page - 1) * limit + 1
  const to   = Math.min(page * limit, count)

  const pages: (number | "…")[] = []
  if (total_pages <= 7) {
    for (let i = 1; i <= total_pages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push("…")
    for (let i = Math.max(2, page - 1); i <= Math.min(total_pages - 1, page + 1); i++) pages.push(i)
    if (page < total_pages - 2) pages.push("…")
    pages.push(total_pages)
  }

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-border/30">
      <div className="flex items-center gap-2">
        <span className="text-[10px] text-muted-foreground">Rows per page</span>
        <div className="relative">
          <select
            value={limit}
            onChange={e => { onLimit(Number(e.target.value)); onPage(1) }}
            className="h-7 pl-2 pr-6 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground appearance-none cursor-pointer"
          >
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
          <ChevronDown className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
        </div>
        <span className="text-[10px] text-muted-foreground">{count > 0 ? `${from}–${to} of ${count}` : "0 results"}</span>
      </div>
      <div className="flex items-center gap-1">
        <button onClick={() => onPage(1)} disabled={page === 1} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronsLeft className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button onClick={() => onPage(page - 1)} disabled={page === 1} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronLeft className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`e${i}`} className="px-1 text-xs text-muted-foreground">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p as number)}
              className={`w-6 h-6 text-[11px] rounded-sm transition-colors ${p === page ? "bg-primary text-primary-foreground" : "hover:bg-accent text-muted-foreground"}`}
            >
              {p}
            </button>
          )
        )}
        <button onClick={() => onPage(page + 1)} disabled={page === total_pages} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
        <button onClick={() => onPage(total_pages)} disabled={page === total_pages} className="p-1 rounded-sm hover:bg-accent disabled:opacity-30 transition-colors">
          <ChevronsRight className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ConvertedVideosPage() {
  const [sessions,    setSessions]    = useState<VideoSession[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, expired: 0, today_created: 0, unique_users: 0, total_views: 0 })
  const [loading,     setLoading]     = useState(true)
  const [search,      setSearch]      = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filter,      setFilter]      = useState<FilterType>("all")
  const [sort,        setSort]        = useState<SortField>("created_at")
  const [dir,         setDir]         = useState<"asc" | "desc">("desc")
  const [page,        setPage]        = useState(1)
  const [limit,       setLimit]       = useState(25)
  const [count,       setCount]       = useState(0)
  const [totalPages,  setTotalPages]  = useState(1)
  const [viewMode,    setViewMode]    = useState<ViewMode>("table")
  const [selected,    setSelected]    = useState<string[]>([])
  const [editSession, setEditSession] = useState<VideoSession | null>(null)
  const [deleteSession, setDeleteSession] = useState<VideoSession | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null)

  const searchRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  // Debounce search
  useEffect(() => {
    if (searchRef.current) clearTimeout(searchRef.current)
    searchRef.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => { if (searchRef.current) clearTimeout(searchRef.current) }
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      page:   String(page),
      limit:  String(limit),
      sort,
      dir,
      filter,
      search: debouncedSearch,
    })
    const res  = await fetch(`/api/video-sessions?${params}`)
    const data: ApiResponse = await res.json()
    if (!data.ok) {
      showToast("Failed to load sessions: " + (data.error ?? "Unknown error"), "error")
      setLoading(false)
      return
    }
    setSessions(data.sessions)
    setStats(data.stats)
    setCount(data.count)
    setTotalPages(data.total_pages)
    setLoading(false)
  }, [page, limit, sort, dir, filter, debouncedSearch])

  useEffect(() => { load() }, [load])

  const handleSort = (f: SortField) => {
    if (sort === f) setDir(d => d === "asc" ? "desc" : "asc")
    else { setSort(f); setDir("desc") }
    setPage(1)
  }

  const toggleSelect = (id: string) =>
    setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const selectAll = () =>
    setSelected(selected.length === sessions.length ? [] : sessions.map(s => s.id))

  const handleBulkDelete = async () => {
    if (!selected.length) return
    setBulkDeleting(true)
    try {
      const res  = await fetch(`/api/video-sessions?ids=${encodeURIComponent(selected.join(","))}`, { method: "DELETE" })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        showToast(json.error ?? "Bulk delete failed", "error")
        return
      }
      showToast(`Deleted ${selected.length} session${selected.length > 1 ? "s" : ""}`)
      setSelected([])
      load()
    } catch {
      showToast("Network error — please try again", "error")
    } finally {
      setBulkDeleting(false)
    }
  }

  const FILTER_TABS: { key: FilterType; label: string; count: number }[] = [
    { key: "all",     label: "All",     count: stats.total },
    { key: "active",  label: "Active",  count: stats.active },
    { key: "expired", label: "Expired", count: stats.expired },
    { key: "today",   label: "Today",   count: stats.today_created },
  ]

  return (
    <div className="p-2 space-y-2">

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-2 rounded-sm text-xs font-medium shadow-lg border ${
              toast.type === "success"
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : "bg-destructive/10 border-destructive/30 text-destructive"
            }`}
          >
            {toast.type === "success" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Modal */}
      <AnimatePresence>
        {editSession && (
          <EditModal
            session={editSession}
            onClose={() => setEditSession(null)}
            onSaved={() => { setEditSession(null); showToast("Session updated"); load() }}
          />
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {deleteSession && (
          <DeleteModal
            session={deleteSession}
            onClose={() => setDeleteSession(null)}
            onDeleted={() => { setDeleteSession(null); showToast("Session deleted"); load() }}
          />
        )}
      </AnimatePresence>

      {/* Stats strip */}
      <motion.div
        className="grid grid-cols-4 gap-2"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {[
          { label: "Total Sessions", value: stats.total,         icon: Clapperboard, color: "text-primary" },
          { label: "Active",         value: stats.active,        icon: CheckCircle2, color: "text-green-400" },
          { label: "Today Created",  value: stats.today_created, icon: Clock,        color: "text-yellow-400" },
          { label: "Unique Users",   value: stats.unique_users,  icon: Users,        color: "text-cyan-400" },
          { label: "Total Views",    value: stats.total_views,   icon: Play,         color: "text-violet-400" },
        ].map(stat => (
          <div key={stat.label} className="p-2 bg-card border border-border/50 rounded-sm flex items-center gap-2">
            <stat.icon className={`w-4 h-4 flex-shrink-0 ${stat.color}`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground leading-none">{loading ? "–" : stat.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{stat.label}</p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Toolbar */}
      <motion.div
        className="flex flex-col sm:flex-row gap-2"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search title, session ID, user ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full h-8 pl-7 pr-3 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2">
              <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Filter dropdown */}
          <div className="relative">
            <select
              value={filter}
              onChange={e => { setFilter(e.target.value as FilterType); setPage(1) }}
              className="h-8 pl-2 pr-6 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground appearance-none cursor-pointer"
            >
              {FILTER_TABS.map(f => (
                <option key={f.key} value={f.key}>{f.label} ({f.count})</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
          </div>

          {/* View toggle */}
          <div className="flex border border-border/50 rounded-sm overflow-hidden">
            {(["table", "grid"] as ViewMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`p-1.5 transition-colors ${viewMode === mode ? "bg-primary/15 text-primary" : "text-muted-foreground hover:text-foreground"}`}
              >
                {mode === "grid" ? <Grid3X3 className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
              </button>
            ))}
          </div>

          {/* Refresh */}
          <button
            onClick={load}
            className="p-1.5 border border-border/50 rounded-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </motion.div>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selected.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 p-2 bg-primary/8 border border-primary/25 rounded-sm"
          >
            <span className="text-xs text-foreground font-medium">{selected.length} selected</span>
            <div className="flex-1" />
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="h-7 px-2 text-xs bg-destructive/10 hover:bg-destructive/20 border border-destructive/25 rounded-sm text-destructive flex items-center gap-1.5 transition-colors disabled:opacity-60"
            >
              {bulkDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
              Delete
            </button>
            <button onClick={() => setSelected([])} className="p-1 hover:bg-accent rounded-sm transition-colors">
              <X className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result count */}
      {!loading && (
        <p className="text-[10px] text-muted-foreground">
          Showing {sessions.length > 0 ? `${(page - 1) * limit + 1}–${Math.min(page * limit, count)}` : "0"} of {count} sessions
          {debouncedSearch && ` for "${debouncedSearch}"`}
        </p>
      )}

      {/* ── TABLE VIEW ─────────────────────────────────────────────────────── */}
      {viewMode === "table" && (
        <motion.div
          className="rounded-sm bg-card border border-border/50 overflow-visible"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full text-xs min-w-[640px]">
              <thead>
                <tr className="border-b border-border/50 bg-muted/20">
                  <th className="w-8 p-2">
                    <input
                      type="checkbox"
                      checked={sessions.length > 0 && selected.length === sessions.length}
                      onChange={selectAll}
                      className="rounded-sm cursor-pointer"
                    />
                  </th>
                  <th className="text-left p-2 font-medium text-muted-foreground">Video</th>
                  <SortTh label="User ID"  field="user_telegram_id" sort={sort} dir={dir} onSort={handleSort} className="hidden sm:table-cell" />
                  <SortTh label="Quality"  field="size"             sort={sort} dir={dir} onSort={handleSort} className="hidden md:table-cell" />
                  <th className="text-left p-2 font-medium text-muted-foreground hidden sm:table-cell">Views</th>
                  <SortTh label="Expires"  field="expires_at"       sort={sort} dir={dir} onSort={handleSort} className="hidden md:table-cell" />
                  <SortTh label="Created"  field="created_at"       sort={sort} dir={dir} onSort={handleSort} className="hidden lg:table-cell" />
                  <th className="w-10 p-2" />
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
                  : sessions.map((s, index) => (
                    <motion.tr
                      key={s.id}
                      className="border-b border-border/25 last:border-0 hover:bg-accent/20 transition-colors"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.025 }}
                    >
                      <td className="p-2">
                        <input type="checkbox" checked={selected.includes(s.id)} onChange={() => toggleSelect(s.id)} className="rounded-sm cursor-pointer" />
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <div className="relative w-16 h-9 rounded-sm overflow-hidden flex-shrink-0 bg-muted/30">
                            {s.poster
                              ? <img src={s.poster} alt="" className="w-full h-full object-cover" />
                              : <div className="w-full h-full flex items-center justify-center"><Film className="w-4 h-4 text-muted-foreground/50" /></div>
                            }
                            {s.duration && (
                              <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-[9px] px-0.5 rounded-[2px] text-white font-mono">
                                {s.duration}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-foreground font-medium truncate max-w-[160px] leading-snug">{s.title}</p>
                            <p className="text-muted-foreground text-[10px] font-mono truncate max-w-[160px]">{s.id.slice(0, 12)}…</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-2 hidden sm:table-cell">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <User className="w-3 h-3" />
                          <span className="font-mono text-[11px]">{s.user_telegram_id ?? "—"}</span>
                        </div>
                      </td>
                      <td className="p-2 hidden md:table-cell">
                        <div className="flex flex-col gap-0.5">
                          {s.quality && <span className="text-[10px] text-foreground font-medium">{s.quality}</span>}
                          {s.size    && <span className="text-[10px] text-muted-foreground flex items-center gap-0.5"><HardDrive className="w-2.5 h-2.5" />{s.size}</span>}
                        </div>
                      </td>
                      <td className="p-2 hidden sm:table-cell">
                        <div className="flex items-center gap-1">
                          <Play className="w-3 h-3 text-violet-400" />
                          <span className="text-[11px] font-medium text-foreground">{(s.views ?? 0).toLocaleString()}</span>
                        </div>
                      </td>
                      <td className="p-2 hidden md:table-cell">
                        <ExpiryBadge expires_at={s.expires_at} />
                      </td>
                      <td className="p-2 hidden lg:table-cell text-muted-foreground">{fmtDate(s.created_at)}</td>
                      <td className="p-2">
                        <EllipsisPopup session={s} onEdit={setEditSession} onDelete={setDeleteSession} />
                      </td>
                    </motion.tr>
                  ))
                }
              </tbody>
            </table>
          </div>

          {/* Empty state */}
          {!loading && sessions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="p-4 bg-muted/20 rounded-sm border border-border/40 mb-3">
                <Film className="w-10 h-10 text-muted-foreground/40" />
              </div>
              <p className="text-sm font-medium text-foreground">No sessions found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {debouncedSearch || filter !== "all" ? "Try adjusting your search or filters" : "Sessions will appear here after users convert Terabox links"}
              </p>
            </div>
          )}

          {/* Pagination */}
          {count > 0 && (
            <div className="p-2">
              <Pagination
                page={page}
                total_pages={totalPages}
                count={count}
                limit={limit}
                onPage={setPage}
                onLimit={l => { setLimit(l); setPage(1) }}
              />
            </div>
          )}
        </motion.div>
      )}

      {/* ── GRID VIEW ──────────────────────────────────────────────────────── */}
      {viewMode === "grid" && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
            {loading
              ? Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="rounded-sm bg-card border border-border/50 overflow-hidden">
                  <div className="aspect-video bg-muted/30 animate-pulse" />
                  <div className="p-2 space-y-1.5">
                    <div className="h-3 bg-muted/40 rounded-sm animate-pulse" />
                    <div className="h-2.5 w-2/3 bg-muted/40 rounded-sm animate-pulse" />
                  </div>
                </div>
              ))
              : sessions.map((s, index) => (
                <motion.div
                  key={s.id}
                  className="group rounded-sm bg-card border border-border/50 overflow-hidden hover:border-primary/30 transition-all"
                  whileHover={{ boxShadow: "0 0 12px rgba(168,85,247,0.12)" }}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                >
                  <div className="relative aspect-video bg-muted/30">
                    {s.poster
                      ? <img src={s.poster} alt="" className="w-full h-full object-cover" />
                      : <div className="w-full h-full flex items-center justify-center"><Film className="w-6 h-6 text-muted-foreground/30" /></div>
                    }
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => setEditSession(s)}
                        className="p-1.5 bg-card/90 rounded-sm hover:bg-primary/20 hover:text-primary transition-colors"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      {s.stream_url && (
                        <button
                          onClick={() => window.open(s.stream_url!, "_blank")}
                          className="p-1.5 bg-card/90 rounded-sm hover:bg-green-500/20 hover:text-green-400 transition-colors"
                          title="Watch"
                        >
                          <Play className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => setDeleteSession(s)}
                        className="p-1.5 bg-card/90 rounded-sm hover:bg-destructive/20 hover:text-destructive transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {/* Badges */}
                    {s.duration && (
                      <span className="absolute bottom-1 right-1 bg-black/80 text-[9px] px-0.5 rounded-[2px] text-white font-mono">
                        {s.duration}
                      </span>
                    )}
                    <span className={`absolute top-1 left-1 px-1 py-0.5 rounded-[2px] text-[9px] font-medium ${
                      isExpired(s.expires_at)
                        ? "bg-red-500/85 text-white"
                        : "bg-green-500/85 text-white"
                    }`}>
                      {isExpired(s.expires_at) ? "Expired" : "Active"}
                    </span>
                    {/* Checkbox */}
                    <div className="absolute top-1 right-1">
                      <input
                        type="checkbox"
                        checked={selected.includes(s.id)}
                        onChange={() => toggleSelect(s.id)}
                        className="rounded-sm cursor-pointer"
                        onClick={e => e.stopPropagation()}
                      />
                    </div>
                  </div>
                  <div className="p-2">
                    <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{s.title}</p>
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        {s.quality && <span>{s.quality}</span>}
                        {s.size    && <><span>·</span><HardDrive className="w-2.5 h-2.5" /><span>{s.size}</span></>}
                      </div>
                      <EllipsisPopup session={s} onEdit={setEditSession} onDelete={setDeleteSession} />
                    </div>
                  </div>
                </motion.div>
              ))
            }
          </div>

          {/* Grid empty state */}
          {!loading && sessions.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="p-4 bg-muted/20 rounded-sm border border-border/40 mb-3">
                <Film className="w-10 h-10 text-muted-foreground/40" />
              </div>
              <p className="text-sm font-medium text-foreground">No sessions found</p>
              <p className="text-xs text-muted-foreground mt-1">
                {debouncedSearch || filter !== "all" ? "Try adjusting your search or filters" : "Sessions will appear here after users convert Terabox links"}
              </p>
            </div>
          )}

          {/* Grid pagination */}
          {count > 0 && (
            <Pagination
              page={page}
              total_pages={totalPages}
              count={count}
              limit={limit}
              onPage={setPage}
              onLimit={l => { setLimit(l); setPage(1) }}
            />
          )}
        </>
      )}
    </div>
  )
}
