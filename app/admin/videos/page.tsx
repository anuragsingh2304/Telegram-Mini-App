"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import type { Video, Channel } from "@/lib/types/database"
import { GlowButton } from "@/components/glow-button"
import {
  Search, Plus, MoreVertical, Edit, Trash2, Eye, Play,
  Grid3X3, List, BarChart2, Link2, Send, Copy, X,
  CheckCircle2, AlertCircle, Loader2, RefreshCw, Film,
  ThumbsUp, Clock, Tag, ExternalLink, ChevronDown, Check
} from "lucide-react"
import Link from "next/link"

// ─── helpers ────────────────────────────────────────────────────────────────

function fmtViews(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toString()
}
function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
}

// ─── Status badge ────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  published: "bg-green-500/15 text-green-400 border border-green-500/20",
  draft:     "bg-yellow-500/15 text-yellow-400 border border-yellow-500/20",
  unlisted:  "bg-blue-500/15 text-blue-400 border border-blue-500/20",
  processing:"bg-purple-500/15 text-purple-400 border border-purple-500/20",
}
function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 rounded-sm text-[10px] font-medium capitalize ${STATUS_STYLES[status] ?? "bg-muted text-muted-foreground"}`}>
      {status}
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
      {[1,2,3].map(i => (
        <td key={i} className="p-2 hidden sm:table-cell">
          <div className="w-16 h-3 bg-muted/40 rounded-sm animate-pulse" />
        </td>
      ))}
      <td className="p-2"><div className="w-6 h-6 bg-muted/40 rounded-sm animate-pulse" /></td>
    </tr>
  )
}

// ─── Ellipsis popup ──────────────────────────────────────────────────────────

interface PopupProps {
  video: Video
  onEdit: (v: Video) => void
  onDelete: (v: Video) => void
  botUrl: string | null
}
function EllipsisPopup({ video, onEdit, onDelete, botUrl }: PopupProps) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const router = useRouter()

  useEffect(() => {
    if (!open) return
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handle)
    return () => document.removeEventListener("mousedown", handle)
  }, [open])

  const telegramUrl = botUrl
    ? `${botUrl.replace(/\/$/, "")}?start=video_${video.id}`
    : `https://t.me/yourbot?start=video_${video.id}`

  const copyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const items = [
    {
      label: "Stats",
      icon: BarChart2,
      color: "text-purple-400",
      action: () => { router.push(`/admin/videos/${video.id}/stats`); setOpen(false) }
    },
    {
      label: "Edit",
      icon: Edit,
      color: "text-blue-400",
      action: () => { onEdit(video); setOpen(false) }
    },
    {
      label: "View Details",
      icon: Eye,
      color: "text-foreground",
      action: () => { router.push(`/admin/videos/${video.id}/stats`); setOpen(false) }
    },
    {
      label: "Watch Video",
      icon: Play,
      color: "text-green-400",
      action: () => { if (video.video_url) window.open(video.video_url, "_blank"); setOpen(false) }
    },
    {
      label: "Telegram URL",
      icon: Send,
      color: "text-cyan-400",
      action: () => { copyUrl(telegramUrl) }
    },
    {
      label: copied ? "Copied!" : "Copy Link",
      icon: copied ? Check : Copy,
      color: copied ? "text-green-400" : "text-muted-foreground",
      action: () => { copyUrl(video.video_url ?? telegramUrl) }
    },
    {
      label: "Open in New Tab",
      icon: ExternalLink,
      color: "text-muted-foreground",
      action: () => { window.open(`/watch/${video.id}`, "_blank"); setOpen(false) }
    },
    { divider: true },
    {
      label: "Delete",
      icon: Trash2,
      color: "text-destructive",
      action: () => { onDelete(video); setOpen(false) }
    },
  ]

  return (
    <div ref={ref} className="relative z-10">
      <button
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v) }}
        className="p-1 hover:bg-accent rounded-sm transition-colors"
      >
        <MoreVertical className="w-4 h-4 text-muted-foreground" />
      </button>

      {/* Fixed portal overlay for popup */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={{ duration: 0.12 }}
            className="fixed right-0 top-full mt-1 w-44 bg-card border border-border/60 rounded-sm shadow-2xl z-[9999] py-1 overflow-hidden"
            style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px rgba(168,85,247,0.08)" }}
          >
            {items.map((item, i) =>
              "divider" in item ? (
                <div key={i} className="my-1 border-t border-border/40" />
              ) : (
                <button
                  key={i}
                  onClick={item.action}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60 transition-colors"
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

// ─── Edit Modal ───────────────────────────────────────────────────────────────

interface EditModalProps {
  video: Video
  channels: Channel[]
  onClose: () => void
  onSaved: () => void
}
function EditModal({ video, channels, onClose, onSaved }: EditModalProps) {
  const [form, setForm] = useState({
    title: video.title,
    description: video.description ?? "",
    video_url: video.video_url ?? "",
    thumbnail_url: video.thumbnail_url ?? "",
    duration: video.duration ?? "",
    status: video.status,
    channel_id: video.channel_id ?? "",
    tags: video.tags?.join(", ") ?? "",
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (k: string, v: string) => setForm(p => ({ ...p, [k]: v }))

  const save = async () => {
    if (!form.title.trim()) { setError("Title is required"); return }
    setSaving(true); setError(null)
    const supabase = createClient()
    const tagsArr = form.tags.split(",").map(t => t.trim().replace(/^#/, "")).filter(Boolean)
    const { error: err } = await supabase.from("videos").update({
      title: form.title.trim(),
      description: form.description.trim() || null,
      video_url: form.video_url.trim() || null,
      thumbnail_url: form.thumbnail_url.trim() || null,
      duration: form.duration.trim() || "0:00",
      status: form.status,
      channel_id: form.channel_id || null,
      tags: tagsArr,
      updated_at: new Date().toISOString(),
    }).eq("id", video.id)
    setSaving(false)
    if (err) { setError(err.message); return }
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
        {/* Header */}
        <div className="flex items-center justify-between p-2 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Edit Video</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm transition-colors">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {/* Body */}
        <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
          {error && (
            <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded-sm">
              <AlertCircle className="w-3.5 h-3.5 text-destructive flex-shrink-0" />
              <p className="text-xs text-destructive">{error}</p>
            </div>
          )}

          {/* Thumbnail preview */}
          {form.thumbnail_url && (
            <div className="relative w-full aspect-video rounded-sm overflow-hidden border border-border/40">
              <img src={form.thumbnail_url} alt="" className="w-full h-full object-cover" />
            </div>
          )}

          <div>
            <label className={labelCls}>Title *</label>
            <input className={inputCls} value={form.title} onChange={e => set("title", e.target.value)} placeholder="Video title" />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea
              className="w-full px-2 py-1.5 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none"
              rows={3}
              value={form.description}
              onChange={e => set("description", e.target.value)}
              placeholder="Video description..."
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={labelCls}>Duration</label>
              <div className="relative">
                <Clock className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                <input className={`${inputCls} pl-6`} value={form.duration} onChange={e => set("duration", e.target.value)} placeholder="0:00" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <div className="relative">
                <select
                  className={`${inputCls} pr-6 appearance-none cursor-pointer`}
                  value={form.status}
                  onChange={e => set("status", e.target.value)}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="processing">Processing</option>
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          <div>
            <label className={labelCls}>Channel</label>
            <div className="relative">
              <select
                className={`${inputCls} pr-6 appearance-none cursor-pointer`}
                value={form.channel_id}
                onChange={e => set("channel_id", e.target.value)}
              >
                <option value="">No Channel</option>
                {channels.map(ch => (
                  <option key={ch.id} value={ch.id}>{ch.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          <div>
            <label className={labelCls}>Video URL</label>
            <div className="relative">
              <Play className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.video_url} onChange={e => set("video_url", e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className={labelCls}>Thumbnail URL</label>
            <div className="relative">
              <Link2 className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.thumbnail_url} onChange={e => set("thumbnail_url", e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div>
            <label className={labelCls}>Tags (comma separated)</label>
            <div className="relative">
              <Tag className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
              <input className={`${inputCls} pl-6`} value={form.tags} onChange={e => set("tags", e.target.value)} placeholder="tag1, tag2, tag3" />
            </div>
          </div>
        </div>

        {/* Footer */}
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

interface DeleteModalProps {
  video: Video
  onClose: () => void
  onDeleted: () => void
}
function DeleteModal({ video, onClose, onDeleted }: DeleteModalProps) {
  const [loading, setLoading] = useState(false)

  const confirm = async () => {
    setLoading(true)
    const supabase = createClient()
    await supabase.from("videos").delete().eq("id", video.id)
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
              <p className="text-sm font-semibold text-foreground">Delete Video</p>
              <p className="text-[10px] text-muted-foreground">This action cannot be undone</p>
            </div>
          </div>
          <div className="p-2 bg-muted/30 rounded-sm border border-border/40">
            <p className="text-xs text-foreground font-medium line-clamp-2">{video.title}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{fmtViews(video.views)} views &middot; {video.status}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            All stats, views, and data for this video will be permanently removed.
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

// ─── Main page ────────────────────────────────────────────────────────────────

type ViewMode = "grid" | "table"
type StatusFilter = "all" | "published" | "draft" | "unlisted" | "processing"

export default function VideosPage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("table")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [selected, setSelected] = useState<string[]>([])
  const [editVideo, setEditVideo] = useState<Video | null>(null)
  const [deleteVideo, setDeleteVideo] = useState<Video | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [botUrl, setBotUrl] = useState<string | null>(null)

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  const loadData = useCallback(async () => {
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const [{ data: vids }, { data: chs }, { data: bot }] = await Promise.all([
      supabase
        .from("videos")
        .select("*, channel:channels(id, name, avatar_url)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.from("channels").select("*").eq("user_id", user.id).order("name"),
      supabase.from("bot_settings").select("mini_app_url").eq("user_id", user.id).maybeSingle(),
    ])

    setVideos((vids as Video[]) ?? [])
    setChannels((chs as Channel[]) ?? [])
    setBotUrl(bot?.mini_app_url ?? null)
    setLoading(false)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const filtered = videos.filter(v => {
    const matchSearch = v.title.toLowerCase().includes(searchQuery.toLowerCase())
    const matchStatus = statusFilter === "all" || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const toggleSelect = (id: string) =>
    setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])

  const selectAll = () =>
    setSelected(selected.length === filtered.length ? [] : filtered.map(v => v.id))

  const handleBulkDelete = async () => {
    if (!selected.length) return
    setBulkDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from("videos").delete().in("id", selected)
    setBulkDeleting(false)
    if (error) { showToast("Delete failed: " + error.message, "error"); return }
    showToast(`Deleted ${selected.length} video${selected.length > 1 ? "s" : ""}`)
    setSelected([])
    loadData()
  }

  const handleBulkPublish = async () => {
    if (!selected.length) return
    const supabase = createClient()
    await supabase.from("videos").update({ status: "published" }).in("id", selected)
    showToast(`Published ${selected.length} video${selected.length > 1 ? "s" : ""}`)
    setSelected([])
    loadData()
  }

  // Stats
  const totalViews = videos.reduce((s, v) => s + v.views, 0)
  const published  = videos.filter(v => v.status === "published").length
  const drafts     = videos.filter(v => v.status === "draft").length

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
        {editVideo && (
          <EditModal
            video={editVideo}
            channels={channels}
            onClose={() => setEditVideo(null)}
            onSaved={() => { setEditVideo(null); showToast("Video updated successfully"); loadData() }}
          />
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {deleteVideo && (
          <DeleteModal
            video={deleteVideo}
            onClose={() => setDeleteVideo(null)}
            onDeleted={() => { setDeleteVideo(null); showToast("Video deleted"); loadData() }}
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
          { label: "Total Videos", value: videos.length, icon: Film, color: "text-primary" },
          { label: "Published", value: published, icon: CheckCircle2, color: "text-green-400" },
          { label: "Drafts", value: drafts, icon: Clock, color: "text-yellow-400" },
          { label: "Total Views", value: fmtViews(totalViews), icon: Eye, color: "text-cyan-400" },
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
            placeholder="Search videos..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-7 pr-3 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2">
              <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Status filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as StatusFilter)}
              className="h-8 pl-2 pr-6 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground appearance-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="unlisted">Unlisted</option>
              <option value="processing">Processing</option>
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
            onClick={loadData}
            className="p-1.5 border border-border/50 rounded-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* Add */}
          <Link href="/admin/upload">
            <GlowButton size="sm">
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Video</span>
            </GlowButton>
          </Link>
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
              onClick={handleBulkPublish}
              className="h-7 px-2 text-xs bg-green-500/10 hover:bg-green-500/20 border border-green-500/25 rounded-sm text-green-400 flex items-center gap-1.5 transition-colors"
            >
              <CheckCircle2 className="w-3 h-3" />
              Publish
            </button>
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
          Showing {filtered.length} of {videos.length} videos
          {searchQuery && ` for "${searchQuery}"`}
        </p>
      )}

      {/* Table View */}
      {viewMode === "table" && (
        <motion.div
          className="rounded-sm bg-card border border-border/50 overflow-visible"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-border/50 bg-muted/20">
                  <th className="w-8 p-2">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && selected.length === filtered.length}
                      onChange={selectAll}
                      className="rounded-sm cursor-pointer"
                    />
                  </th>
                  <th className="text-left p-2 font-medium text-muted-foreground">Video</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden sm:table-cell">Status</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden md:table-cell">Views</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden md:table-cell">Likes</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden lg:table-cell">Duration</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                  <th className="w-10 p-2"></th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
                  : filtered.map((video, index) => (
                    <motion.tr
                      key={video.id}
                      className="border-b border-border/25 last:border-0 hover:bg-accent/20 transition-colors"
                      initial={{ opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03 }}
                    >
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={selected.includes(video.id)}
                          onChange={() => toggleSelect(video.id)}
                          className="rounded-sm cursor-pointer"
                        />
                      </td>
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          {/* Thumbnail */}
                          <div className="relative w-16 h-9 rounded-sm overflow-hidden flex-shrink-0 bg-muted/30">
                            {video.thumbnail_url
                              ? <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover" />
                              : <div className="w-full h-full flex items-center justify-center"><Film className="w-4 h-4 text-muted-foreground/50" /></div>
                            }
                            <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-[9px] px-0.5 rounded-[2px] text-white font-mono">
                              {video.duration}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-foreground font-medium truncate max-w-[180px] leading-snug">{video.title}</p>
                            <p className="text-muted-foreground text-[10px] truncate max-w-[180px]">
                              {(video as any).channel?.name ?? "No channel"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-2 hidden sm:table-cell"><StatusBadge status={video.status} /></td>
                      <td className="p-2 hidden md:table-cell text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {fmtViews(video.views)}
                        </div>
                      </td>
                      <td className="p-2 hidden md:table-cell text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <ThumbsUp className="w-3 h-3" />
                          {fmtViews(video.likes)}
                        </div>
                      </td>
                      <td className="p-2 hidden lg:table-cell text-muted-foreground font-mono text-[11px]">
                        {video.duration}
                      </td>
                      <td className="p-2 hidden lg:table-cell text-muted-foreground">
                        {fmtDate(video.created_at)}
                      </td>
                      <td className="p-2">
                        <EllipsisPopup
                          video={video}
                          onEdit={setEditVideo}
                          onDelete={setDeleteVideo}
                          botUrl={botUrl}
                        />
                      </td>
                    </motion.tr>
                  ))
                }
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Grid View */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2">
          {loading
            ? Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-sm bg-card border border-border/50 overflow-hidden">
                <div className="aspect-video bg-muted/30 animate-pulse" />
                <div className="p-2 space-y-1.5">
                  <div className="h-3 bg-muted/40 rounded-sm animate-pulse" />
                  <div className="h-2.5 w-2/3 bg-muted/40 rounded-sm animate-pulse" />
                </div>
              </div>
            ))
            : filtered.map((video, index) => (
              <motion.div
                key={video.id}
                className="group rounded-sm bg-card border border-border/50 overflow-hidden hover:border-primary/30 transition-all"
                style={{ boxShadow: "0 0 0 0 transparent" }}
                whileHover={{ boxShadow: "0 0 12px rgba(168,85,247,0.12)" }}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04 }}
              >
                {/* Thumbnail */}
                <div className="relative aspect-video bg-muted/30">
                  {video.thumbnail_url
                    ? <img src={video.thumbnail_url} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center"><Film className="w-6 h-6 text-muted-foreground/30" /></div>
                  }
                  {/* Hover actions */}
                  <div className="absolute inset-0 bg-background/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                    <button
                      onClick={() => setEditVideo(video)}
                      className="p-1.5 bg-card/90 rounded-sm hover:bg-primary/20 hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <Link href={`/admin/videos/${video.id}/stats`}>
                      <button className="p-1.5 bg-card/90 rounded-sm hover:bg-purple-500/20 hover:text-purple-400 transition-colors" title="Stats">
                        <BarChart2 className="w-3.5 h-3.5" />
                      </button>
                    </Link>
                    <button
                      onClick={() => setDeleteVideo(video)}
                      className="p-1.5 bg-card/90 rounded-sm hover:bg-destructive/20 hover:text-destructive transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <span className="absolute bottom-1 right-1 bg-black/80 text-[9px] px-0.5 rounded-[2px] text-white font-mono">
                    {video.duration}
                  </span>
                  <span className={`absolute top-1 left-1 px-1 py-0.5 rounded-[2px] text-[9px] font-medium capitalize ${
                    video.status === "published" ? "bg-green-500/85 text-white" :
                    video.status === "draft" ? "bg-yellow-500/85 text-white" :
                    "bg-blue-500/85 text-white"
                  }`}>
                    {video.status}
                  </span>
                  {/* Select checkbox */}
                  <div className="absolute top-1 right-1">
                    <input
                      type="checkbox"
                      checked={selected.includes(video.id)}
                      onChange={() => toggleSelect(video.id)}
                      className="rounded-sm cursor-pointer"
                      onClick={e => e.stopPropagation()}
                    />
                  </div>
                </div>
                {/* Info */}
                <div className="p-2">
                  <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{video.title}</p>
                  <div className="flex items-center justify-between mt-1">
                    <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                      <Eye className="w-2.5 h-2.5" />
                      {fmtViews(video.views)}
                    </p>
                    <EllipsisPopup
                      video={video}
                      onEdit={setEditVideo}
                      onDelete={setDeleteVideo}
                      botUrl={botUrl}
                    />
                  </div>
                </div>
              </motion.div>
            ))
          }
        </div>
      )}

      {/* Empty State */}
      {!loading && filtered.length === 0 && (
        <motion.div
          className="flex flex-col items-center justify-center py-16 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="p-4 bg-muted/20 rounded-sm border border-border/40 mb-3">
            <Film className="w-10 h-10 text-muted-foreground/40" />
          </div>
          <p className="text-sm font-medium text-foreground">
            {searchQuery || statusFilter !== "all" ? "No videos match your filters" : "No videos yet"}
          </p>
          <p className="text-xs text-muted-foreground mt-1 mb-4">
            {searchQuery || statusFilter !== "all"
              ? "Try adjusting your search or filters"
              : "Upload your first video to get started"}
          </p>
          {!(searchQuery || statusFilter !== "all") && (
            <Link href="/admin/upload">
              <GlowButton size="sm">
                <Plus className="w-3.5 h-3.5" />
                Upload Video
              </GlowButton>
            </Link>
          )}
        </motion.div>
      )}
    </div>
  )
}
