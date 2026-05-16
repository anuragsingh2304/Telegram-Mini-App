"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { GlowButton } from "@/components/glow-button"
import {
  Search, MoreVertical, Edit, Trash2, Eye, Play,
  List, Copy, X, CheckCircle2, AlertCircle, Loader2,
  RefreshCw, Film, Clock, HardDrive, ExternalLink,
  Check, ChevronDown, User, Link2, Calendar, Layers,
} from "lucide-react"

// ─── Types ───────────────────────────────────────────────────────────────────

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
  view_count?: number
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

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
  if (h > 0) return `${h}h ${m}m left`
  return `${m}m left`
}

// ─── Status badge ─────────────────────────────────────────────────────────────

function ExpiryBadge({ expires_at }: { expires_at: string }) {
  const expired = isExpired(expires_at)
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm text-[10px] font-medium ${
      expired
        ? "bg-red-500/15 text-red-400 border border-red-500/20"
        : "bg-green-500/15 text-green-400 border border-green-500/20"
    }`}>
      {expired ? "Expired" : "Active"}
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

// ─── Ellipsis popup ───────────────────────────────────────────────────────────

interface PopupProps {
  session: VideoSession
  onEdit: (s: VideoSession) => void
  onDelete: (s: VideoSession) => void
}
function EllipsisPopup({ session, onEdit, onDelete }: PopupProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handle(e: MouseEvent) {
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

// ─── Detail / Edit Drawer ─────────────────────────────────────────────────────

interface EditDrawerProps {
  session: VideoSession
  onClose: () => void
  onSaved: (updated: VideoSession) => void
}
function EditDrawer({ session, onClose, onSaved }: EditDrawerProps) {
  const [form, setForm] = useState({
    title: session.title,
    quality: session.quality ?? "",
    duration: session.duration ?? "",
    size: session.size ?? "",
    stream_url: session.stream_url ?? "",
    download_url: session.download_url ?? "",
    poster: session.poster ?? "",
    channel_url: session.channel_url ?? "",
    expires_at: session.expires_at.slice(0, 16), // datetime-local format
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.title.trim()) { setError("Title is required"); return }
    setSaving(true); setError(null)
    const supabase = createClient()
    const { data, error: err } = await supabase
      .from("video_sessions")
      .update({
        title:        form.title.trim(),
        quality:      form.quality.trim() || null,
        duration:     form.duration.trim() || null,
        size:         form.size.trim() || null,
        stream_url:   form.stream_url.trim() || null,
        download_url: form.download_url.trim() || null,
        poster:       form.poster.trim() || null,
        channel_url:  form.channel_url.trim() || null,
        expires_at:   new Date(form.expires_at).toISOString(),
      })
      .eq("id", session.id)
      .select()
      .single()
    setSaving(false)
    if (err) { setError(err.message); return }
    onSaved(data as VideoSession)
  }

  const inputCls = "w-full h-8 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
  const labelCls = "block text-[10px] font-medium text-muted-foreground mb-1"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="w-full max-w-lg bg-card border border-border/60 rounded-sm shadow-2xl flex flex-col max-h-[90vh]"
        style={{ boxShadow: "0 0 0 1px rgba(168,85,247,0.15), 0 24px 48px rgba(0,0,0,0.5)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-3 border-b border-border/50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Edit Converted Video</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <div className="p-3 space-y-2.5 overflow-y-auto flex-1">
          {error && (
            <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded-sm">
              <AlertCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}

          {/* Session ID (read-only) */}
          <div>
            <label className={labelCls}>Session ID</label>
            <div className="flex items-center gap-1">
              <input
                className={`${inputCls} font-mono text-[10px] text-muted-foreground cursor-default`}
                value={session.id}
                readOnly
              />
              <button
                onClick={() => navigator.clipboard.writeText(session.id)}
                className="h-8 px-2 bg-muted/40 border border-border/50 rounded-sm hover:bg-muted/70 transition-colors flex-shrink-0"
                title="Copy ID"
              >
                <Copy className="w-3 h-3 text-muted-foreground" />
              </button>
            </div>
          </div>

          {/* Poster preview */}
          {form.poster && (
            <div className="relative w-full aspect-video rounded-sm overflow-hidden border border-border/40">
              <img src={form.poster} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <div>
            <label className={labelCls}>Title *</label>
            <input
              className={inputCls}
              value={form.title}
              onChange={e => set("title", e.target.value)}
              placeholder="Video title"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Quality</label>
              <input className={inputCls} value={form.quality} onChange={e => set("quality", e.target.value)} placeholder="720p" />
            </div>
            <div>
              <label className={labelCls}>Duration</label>
              <div className="relative">
                <Clock className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <input className={`${inputCls} pl-6`} value={form.duration} onChange={e => set("duration", e.target.value)} placeholder="12:34" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Size</label>
              <div className="relative">
                <HardDrive className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <input className={`${inputCls} pl-6`} value={form.size} onChange={e => set("size", e.target.value)} placeholder="1.2 GB" />
              </div>
            </div>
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
              <Link2 className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.download_url} onChange={e => set("download_url", e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className={labelCls}>Poster URL</label>
            <div className="relative">
              <Eye className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.poster} onChange={e => set("poster", e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className={labelCls}>Channel URL</label>
            <div className="relative">
              <ExternalLink className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.channel_url} onChange={e => set("channel_url", e.target.value)} placeholder="https://t.me/..." />
            </div>
          </div>

          <div>
            <label className={labelCls}>Expires At</label>
            <div className="relative">
              <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input
                type="datetime-local"
                className={`${inputCls} pl-6`}
                value={form.expires_at}
                onChange={e => set("expires_at", e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-3 border-t border-border/50 flex-shrink-0">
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

interface DeleteModalProps {
  session: VideoSession
  onClose: () => void
  onDeleted: () => void
}
function DeleteModal({ session, onClose, onDeleted }: DeleteModalProps) {
  const [loading, setLoading] = useState(false)

  const confirm = async () => {
    setLoading(true)
    const supabase = createClient()
    await supabase.from("video_sessions").delete().eq("id", session.id)
    setLoading(false)
    onDeleted()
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
          <p className="text-xs text-muted-foreground">
            The session and all associated data will be permanently removed.
          </p>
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

// ─── Bulk Delete Confirm ──────────────────────────────────────────────────────

interface BulkDeleteProps {
  count: number
  onClose: () => void
  onConfirm: () => void
  loading: boolean
}
function BulkDeleteConfirm({ count, onClose, onConfirm, loading }: BulkDeleteProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 bg-background/80 backdrop-blur-sm">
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

// ─── Main page ────────────────────────────────────────────────────────────────

type FilterType = "all" | "active" | "expired"

export default function ConvertedVideosPage() {
  const [sessions, setSessions]         = useState<VideoSession[]>([])
  const [loading, setLoading]           = useState(true)
  const [searchQuery, setSearchQuery]   = useState("")
  const [filter, setFilter]             = useState<FilterType>("all")
  const [selected, setSelected]         = useState<string[]>([])
  const [editSession, setEditSession]   = useState<VideoSession | null>(null)
  const [deleteSession, setDeleteSession] = useState<VideoSession | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [showBulkConfirm, setShowBulkConfirm] = useState(false)
  const [toast, setToast]               = useState<{ msg: string; type: "success" | "error" } | null>(null)

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const { data, error } = await supabase
      .from("video_sessions")
      .select("id, title, stream_url, download_url, all_stream_urls, poster, size, duration, quality, channel_url, user_telegram_id, expires_at, created_at, view_count")
      .order("created_at", { ascending: false })
    if (error) {
      showToast("Failed to load sessions: " + error.message, "error")
    } else {
      setSessions((data as VideoSession[]) ?? [])
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const filtered = sessions.filter(s => {
    const matchSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase())
      || s.id.toLowerCase().includes(searchQuery.toLowerCase())
      || (s.user_telegram_id ?? "").includes(searchQuery)
    const matchFilter =
      filter === "all" ? true :
      filter === "active" ? !isExpired(s.expires_at) :
      isExpired(s.expires_at)
    return matchSearch && matchFilter
  })

  const toggleSelect = (id: string) =>
    setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const selectAll = () =>
    setSelected(selected.length === filtered.length ? [] : filtered.map(s => s.id))

  const handleBulkDelete = async () => {
    setBulkDeleting(true)
    const supabase = createClient()
    await supabase.from("video_sessions").delete().in("id", selected)
    setSessions(p => p.filter(s => !selected.includes(s.id)))
    setSelected([])
    setBulkDeleting(false)
    setShowBulkConfirm(false)
    showToast(`${selected.length} sessions deleted`)
  }

  const handleDeleted = (id: string) => {
    setSessions(p => p.filter(s => s.id !== id))
    setDeleteSession(null)
    showToast("Session deleted")
  }

  const handleSaved = (updated: VideoSession) => {
    setSessions(p => p.map(s => s.id === updated.id ? updated : s))
    setEditSession(null)
    showToast("Session updated")
  }

  // Stats
  const totalSessions = sessions.length
  const activeSessions = sessions.filter(s => !isExpired(s.expires_at)).length
  const totalViews = sessions.reduce((acc, s) => acc + (s.view_count ?? 0), 0)
  const uniqueUsers = new Set(sessions.map(s => s.user_telegram_id).filter(Boolean)).size

  const filterLabels: { key: FilterType; label: string }[] = [
    { key: "all", label: "All" },
    { key: "active", label: "Active" },
    { key: "expired", label: "Expired" },
  ]

  return (
    <div className="p-2 sm:p-4 space-y-3 max-w-full overflow-x-hidden">

      {/* ── Stats row ──────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { icon: Film,    label: "Total Sessions",  value: totalSessions,  color: "text-primary" },
          { icon: CheckCircle2, label: "Active",     value: activeSessions, color: "text-green-400" },
          { icon: Eye,     label: "Total Views",     value: totalViews,     color: "text-blue-400" },
          { icon: User,    label: "Unique Users",    value: uniqueUsers,    color: "text-purple-400" },
        ].map(stat => (
          <div key={stat.label} className="bg-card border border-border/50 rounded-sm p-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <stat.icon className={`w-3.5 h-3.5 ${stat.color}`} />
              <p className="text-[10px] text-muted-foreground">{stat.label}</p>
            </div>
            <p className="text-lg font-bold text-foreground">{stat.value.toLocaleString()}</p>
          </div>
        ))}
      </div>

      {/* ── Toolbar ────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search title, session ID, user ID..."
            className="w-full h-8 pl-7 pr-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2">
              <X className="w-3 h-3 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1">
          {filterLabels.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`h-7 px-2.5 text-[11px] rounded-sm border transition-colors ${
                filter === key
                  ? "bg-primary/15 border-primary/40 text-primary"
                  : "bg-muted/30 border-border/40 text-muted-foreground hover:bg-muted/50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 ml-auto">
          {selected.length > 0 && (
            <button
              onClick={() => setShowBulkConfirm(true)}
              className="h-7 px-2 text-xs bg-destructive/10 hover:bg-destructive/20 border border-destructive/30 rounded-sm text-destructive flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              Delete ({selected.length})
            </button>
          )}
          <button
            onClick={loadData}
            disabled={loading}
            className="h-7 w-7 flex items-center justify-center bg-muted/40 hover:bg-muted/70 border border-border/50 rounded-sm transition-colors disabled:opacity-50"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-muted-foreground ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* ── Table ──────────────────────────────────────────────────────────── */}
      <div className="bg-card border border-border/50 rounded-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/40 bg-muted/20">
                <th className="p-2 w-8">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selected.length === filtered.length}
                    onChange={selectAll}
                    className="w-3.5 h-3.5 rounded-sm accent-primary cursor-pointer"
                  />
                </th>
                <th className="p-2 text-left font-medium text-muted-foreground">Video</th>
                <th className="p-2 text-left font-medium text-muted-foreground hidden md:table-cell">
                  <div className="flex items-center gap-1"><User className="w-3 h-3" />User ID</div>
                </th>
                <th className="p-2 text-left font-medium text-muted-foreground hidden sm:table-cell">
                  <div className="flex items-center gap-1"><Layers className="w-3 h-3" />Info</div>
                </th>
                <th className="p-2 text-left font-medium text-muted-foreground hidden lg:table-cell">
                  <div className="flex items-center gap-1"><Eye className="w-3 h-3" />Views</div>
                </th>
                <th className="p-2 text-left font-medium text-muted-foreground hidden sm:table-cell">Status</th>
                <th className="p-2 text-left font-medium text-muted-foreground hidden lg:table-cell">
                  <div className="flex items-center gap-1"><Calendar className="w-3 h-3" />Created</div>
                </th>
                <th className="p-2 w-8" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Film className="w-8 h-8 text-muted-foreground/30" />
                      <p className="text-sm text-muted-foreground">
                        {searchQuery ? "No sessions match your search" : "No converted video sessions yet"}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((session, idx) => (
                  <motion.tr
                    key={session.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.015 }}
                    className={`border-b border-border/20 hover:bg-accent/30 transition-colors ${
                      selected.includes(session.id) ? "bg-primary/5" : ""
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selected.includes(session.id)}
                        onChange={() => toggleSelect(session.id)}
                        className="w-3.5 h-3.5 rounded-sm accent-primary cursor-pointer"
                      />
                    </td>

                    {/* Video info */}
                    <td className="p-2 max-w-[180px] sm:max-w-[240px]">
                      <div className="flex items-center gap-2">
                        {session.poster ? (
                          <img
                            src={session.poster}
                            alt=""
                            className="w-14 h-9 object-cover rounded-sm flex-shrink-0 border border-border/30"
                          />
                        ) : (
                          <div className="w-14 h-9 bg-muted/30 rounded-sm flex items-center justify-center flex-shrink-0 border border-border/30">
                            <Film className="w-4 h-4 text-muted-foreground/40" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{session.title}</p>
                          <p className="text-[10px] text-muted-foreground font-mono truncate">{session.id}</p>
                        </div>
                      </div>
                    </td>

                    {/* User ID */}
                    <td className="p-2 hidden md:table-cell">
                      {session.user_telegram_id ? (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3 text-muted-foreground/50 flex-shrink-0" />
                          <span className="text-[11px] text-muted-foreground font-mono">{session.user_telegram_id}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-muted-foreground/40">—</span>
                      )}
                    </td>

                    {/* Quality / duration / size */}
                    <td className="p-2 hidden sm:table-cell">
                      <div className="flex flex-wrap items-center gap-1">
                        {session.quality && (
                          <span className="text-[10px] px-1 py-0.5 bg-violet-500/10 text-violet-400 rounded-sm border border-violet-500/20">
                            {session.quality}
                          </span>
                        )}
                        {session.duration && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <Clock className="w-2.5 h-2.5" />{session.duration}
                          </span>
                        )}
                        {session.size && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                            <HardDrive className="w-2.5 h-2.5" />{session.size}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Views */}
                    <td className="p-2 hidden lg:table-cell">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-blue-400/70" />
                        <span className="text-xs font-medium text-foreground">
                          {(session.view_count ?? 0).toLocaleString()}
                        </span>
                      </div>
                    </td>

                    {/* Status */}
                    <td className="p-2 hidden sm:table-cell">
                      <div className="space-y-1">
                        <ExpiryBadge expires_at={session.expires_at} />
                        <p className="text-[10px] text-muted-foreground">{timeLeft(session.expires_at)}</p>
                      </div>
                    </td>

                    {/* Created at */}
                    <td className="p-2 hidden lg:table-cell">
                      <p className="text-[11px] text-foreground">{fmtDate(session.created_at)}</p>
                      <p className="text-[10px] text-muted-foreground">{fmtTime(session.created_at)}</p>
                    </td>

                    {/* Actions */}
                    <td className="p-2">
                      <EllipsisPopup
                        session={session}
                        onEdit={setEditSession}
                        onDelete={setDeleteSession}
                      />
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        {!loading && filtered.length > 0 && (
          <div className="flex items-center justify-between px-3 py-2 border-t border-border/30 bg-muted/10">
            <p className="text-[10px] text-muted-foreground">
              {selected.length > 0
                ? `${selected.length} of ${filtered.length} selected`
                : `${filtered.length} session${filtered.length !== 1 ? "s" : ""}`}
            </p>
            <div className="flex items-center gap-1">
              <List className="w-3 h-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">{totalSessions} total</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────────────── */}
      <AnimatePresence>
        {editSession && (
          <EditDrawer
            session={editSession}
            onClose={() => setEditSession(null)}
            onSaved={handleSaved}
          />
        )}
        {deleteSession && (
          <DeleteModal
            session={deleteSession}
            onClose={() => setDeleteSession(null)}
            onDeleted={() => handleDeleted(deleteSession.id)}
          />
        )}
        {showBulkConfirm && (
          <BulkDeleteConfirm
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
            className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] flex items-center gap-2 px-3 py-2 rounded-sm border shadow-xl text-xs font-medium ${
              toast.type === "error"
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : "bg-green-500/10 border-green-500/30 text-green-400"
            }`}
          >
            {toast.type === "error"
              ? <AlertCircle className="w-3.5 h-3.5" />
              : <CheckCircle2 className="w-3.5 h-3.5" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
