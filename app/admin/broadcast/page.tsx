"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef, useCallback } from "react"
import { createClient } from "@/lib/supabase/client"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import {
  Send, Users, User, ImageIcon, Video, Link2, Plus, Trash2,
  Eye, Clock, CheckCircle2, XCircle, Search, MoreVertical,
  RefreshCw, AlertCircle, Loader2, Calendar, Copy, Check,
  BadgeCheck, ChevronDown, X, ExternalLink
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import type { Broadcast, BroadcastButton } from "@/lib/types/database"

// ── helpers ────────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    sent:      { label: "Sent",      cls: "bg-green-500/10 text-green-400 border-green-500/20" },
    scheduled: { label: "Scheduled", cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" },
    draft:     { label: "Draft",     cls: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" },
    failed:    { label: "Failed",    cls: "bg-red-500/10 text-red-400 border-red-500/20" },
  }
  const s = map[status] ?? map.draft
  return (
    <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded-sm border ${s.cls}`}>
      {s.label}
    </span>
  )
}

// ── view modal ────────────────────────────────────────────────────────────────
function ViewModal({ broadcast, onClose }: { broadcast: Broadcast; onClose: () => void }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", fn)
    return () => document.removeEventListener("keydown", fn)
  }, [onClose])

  const buttons = Array.isArray(broadcast.buttons) ? broadcast.buttons as BroadcastButton[] : []

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-2"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="w-full max-w-md bg-card border border-border/60 rounded-sm shadow-2xl overflow-hidden"
          style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(168,85,247,0.1)" }}
          initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 12 }}
          transition={{ duration: 0.15 }}
          onClick={e => e.stopPropagation()}
        >
          {/* header */}
          <div className="flex items-center justify-between p-2 border-b border-border/50">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold text-foreground">Broadcast Details</span>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={broadcast.status} />
              <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm transition-colors">
                <X className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>

          <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
            {/* message preview */}
            <div className="p-2 bg-background border border-border/50 rounded-sm">
              <p className="text-[10px] text-muted-foreground mb-1 font-medium uppercase tracking-wide">Message</p>
              <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">{broadcast.message}</p>
            </div>

            {/* meta grid */}
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-0.5">Target</p>
                <p className="text-xs font-medium text-foreground capitalize flex items-center gap-1">
                  {broadcast.target_type === "all" ? <Users className="w-3 h-3 text-primary" /> : <User className="w-3 h-3 text-primary" />}
                  {broadcast.target_type === "all" ? "All Users" : `${(broadcast.target_users ?? []).length} Users`}
                </p>
              </div>
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-0.5">Reach</p>
                <p className="text-xs font-medium text-foreground">{broadcast.sent_count.toLocaleString()} sent</p>
              </div>
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-0.5">Media</p>
                <p className="text-xs font-medium text-foreground capitalize">{broadcast.media_type ?? "None"}</p>
              </div>
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-0.5">Created</p>
                <p className="text-xs font-medium text-foreground">{new Date(broadcast.created_at).toLocaleDateString()}</p>
              </div>
            </div>

            {/* scheduled time */}
            {broadcast.scheduled_at && (
              <div className="p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-sm flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-yellow-400 shrink-0" />
                <div>
                  <p className="text-[10px] text-yellow-400 font-medium">Scheduled for</p>
                  <p className="text-xs text-foreground">{new Date(broadcast.scheduled_at).toLocaleString()}</p>
                </div>
              </div>
            )}

            {/* media url */}
            {broadcast.media_url && (
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-1 font-medium">Media URL</p>
                {broadcast.media_type === "image" ? (
                  <img src={broadcast.media_url} alt="media" className="w-full rounded-sm object-cover max-h-40" />
                ) : (
                  <p className="text-xs text-primary break-all">{broadcast.media_url}</p>
                )}
              </div>
            )}

            {/* buttons */}
            {buttons.length > 0 && (
              <div className="p-2 bg-background border border-border/50 rounded-sm">
                <p className="text-[10px] text-muted-foreground mb-1.5 font-medium">Inline Buttons</p>
                <div className="flex flex-wrap gap-1">
                  {buttons.map((b, i) => (
                    <a
                      key={i}
                      href={b.url || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 border border-primary/20 text-primary text-[10px] rounded-sm hover:bg-primary/20 transition-colors"
                    >
                      <ExternalLink className="w-2.5 h-2.5" />
                      {b.text || "Button"}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

// ── delete confirm modal ────────────────────────────────────────────────────────
function DeleteModal({ broadcast, onConfirm, onClose, loading }: {
  broadcast: Broadcast
  onConfirm: () => void
  onClose: () => void
  loading: boolean
}) {
  return (
    <motion.div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-2"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-sm bg-card border border-border/60 rounded-sm shadow-2xl p-2"
        style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.5)" }}
        initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }}
        transition={{ duration: 0.15 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-2 mb-3">
          <div className="w-8 h-8 rounded-sm bg-red-500/15 flex items-center justify-center shrink-0">
            <Trash2 className="w-4 h-4 text-red-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Delete Broadcast</p>
            <p className="text-xs text-muted-foreground mt-0.5">This action cannot be undone.</p>
          </div>
        </div>
        <div className="p-2 bg-background border border-border/50 rounded-sm mb-3">
          <p className="text-xs text-foreground line-clamp-2">{broadcast.message}</p>
          <div className="flex items-center gap-2 mt-1.5">
            <StatusBadge status={broadcast.status} />
            <span className="text-[10px] text-muted-foreground">{broadcast.sent_count.toLocaleString()} sent</span>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 h-8 text-xs border border-border/50 rounded-sm text-muted-foreground hover:bg-accent transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 h-8 text-xs bg-red-500/90 hover:bg-red-500 text-white rounded-sm transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ── action menu for history rows ───────────────────────────────────────────────
function HistoryMenu({
  broadcast,
  onDelete,
  onResend,
  onCopy,
  onView,
}: {
  broadcast: Broadcast
  onDelete: (b: Broadcast) => void
  onResend: (b: Broadcast) => void
  onCopy: (msg: string) => void
  onView: (b: Broadcast) => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ top: 0, right: 0 })

  useEffect(() => {
    if (!open) return
    const fn = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [open])

  const handleOpen = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect()
      setPos({
        top: rect.bottom + window.scrollY + 4,
        right: window.innerWidth - rect.right,
      })
    }
    setOpen(v => !v)
  }

  const items = [
    { icon: Eye,    label: "View Details", color: "text-primary",    action: () => { onView(broadcast); setOpen(false) } },
    { icon: Copy,   label: "Copy Message", color: "text-blue-400",   action: () => { onCopy(broadcast.message); setOpen(false) } },
    { icon: Send,   label: "Resend",       color: "text-green-400",  action: () => { onResend(broadcast); setOpen(false) } },
    { icon: Trash2, label: "Delete",       color: "text-red-400",    action: () => { onDelete(broadcast); setOpen(false) } },
  ]

  return (
    <div ref={ref} className="relative z-10">
      <button
        ref={btnRef}
        onClick={handleOpen}
        className="p-1 hover:bg-accent rounded-sm transition-colors"
      >
        <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={{ duration: 0.12 }}
            className="fixed w-44 bg-card border border-border/60 rounded-sm shadow-2xl z-[9999] py-1 overflow-hidden"
            style={{
              top: pos.top,
              right: pos.right,
              boxShadow: "0 8px 32px rgba(0,0,0,0.45), 0 0 0 1px rgba(168,85,247,0.12)"
            }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                onClick={item.action}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-accent/60 transition-colors text-left"
              >
                <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                <span className="text-xs text-foreground">{item.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ── main component ─────────────────────────────────────────────────────────────
export default function BroadcastPage() {
  const supabase = createClient()

  // form state
  const [broadcastType, setBroadcastType] = useState<"all" | "specific">("all")
  const [message, setMessage]             = useState("")
  const [inlineButtons, setInlineButtons] = useState<BroadcastButton[]>([])
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [userSearch, setUserSearch]       = useState("")
  const [showUserDrop, setShowUserDrop]   = useState(false)
  const [mediaType, setMediaType]         = useState<"none" | "image" | "video">("none")
  const [mediaUrl, setMediaUrl]           = useState("")
  const [enablePreview, setEnablePreview] = useState(true)
  const [scheduleEnabled, setScheduleEnabled] = useState(false)
  const [scheduledAt, setScheduledAt]     = useState("")

  // data state
  const [history, setHistory]     = useState<Broadcast[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [sending, setSending]     = useState(false)
  const [error, setError]         = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [copied, setCopied]         = useState(false)
  const [userCount, setUserCount]   = useState<number | null>(null)
  const [viewBroadcast, setViewBroadcast]     = useState<Broadcast | null>(null)
  const [deleteBroadcast, setDeleteBroadcast] = useState<Broadcast | null>(null)
  const [deleteLoading, setDeleteLoading]     = useState(false)

  // stats derived from history
  const totalSent      = history.filter(b => b.status === "sent").length
  const thisWeek       = history.filter(b => {
    const d = new Date(b.created_at)
    return b.status === "sent" && (Date.now() - d.getTime()) < 7 * 86400000
  }).length
  const successRate    = history.length
    ? Math.round((history.filter(b => b.status === "sent").length / history.length) * 1000) / 10
    : 0
  const avgReach = history.length
    ? Math.round(history.reduce((a, b) => a + b.sent_count, 0) / history.length)
    : 0

  const userDropRef = useRef<HTMLDivElement>(null)

  // close user dropdown on outside click
  useEffect(() => {
    if (!showUserDrop) return
    const fn = (e: MouseEvent) => {
      if (userDropRef.current && !userDropRef.current.contains(e.target as Node))
        setShowUserDrop(false)
    }
    document.addEventListener("mousedown", fn)
    return () => document.removeEventListener("mousedown", fn)
  }, [showUserDrop])

  // fetch broadcast history scoped to the current user
  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoadingHistory(false); return }
    const { data, error: err } = await supabase
      .from("broadcasts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)
    if (!err && data) setHistory(data as Broadcast[])
    setLoadingHistory(false)
  }, [])

  // fetch real user count from Supabase
  const fetchUserCount = useCallback(async () => {
    const { count, error: err } = await supabase
      .from("broadcasts")
      .select("id", { count: "exact", head: true })
    // broadcasts table doesn't hold users — try channels as proxy
    // actual user count: count distinct user_ids from any table
    const { count: videoUserCount } = await supabase
      .from("videos")
      .select("user_id", { count: "exact", head: true })

    // Use auth admin API via RPC if available, else count distinct users from videos+channels
    const { data: rpcData } = await supabase.rpc("get_user_count").maybeSingle()
    if (rpcData && typeof rpcData === "number") {
      setUserCount(rpcData)
      return
    }
    // Fallback: count distinct user_ids across all owned rows (channels + videos)
    const { data: chanData } = await supabase
      .from("channels")
      .select("user_id")
    const { data: vidData } = await supabase
      .from("videos")
      .select("user_id")
    const unique = new Set([
      ...(chanData ?? []).map((r: { user_id: string }) => r.user_id),
      ...(vidData ?? []).map((r: { user_id: string }) => r.user_id),
    ])
    setUserCount(unique.size)
  }, [])

  useEffect(() => {
    fetchHistory()
    fetchUserCount()
  }, [fetchHistory, fetchUserCount])

  // inline button helpers
  const addBtn = () =>
    setInlineButtons(prev => [...prev, { id: Date.now().toString(), text: "", url: "" }])
  const removeBtn = (id: string) =>
    setInlineButtons(prev => prev.filter(b => b.id !== id))
  const updateBtn = (id: string, field: "text" | "url", val: string) =>
    setInlineButtons(prev => prev.map(b => b.id === id ? { ...b, [field]: val } : b))

  // user tag helpers (mock users since no users table yet)
  const mockUsers = [
    { id: "u1", name: "John Doe",    username: "@johndoe" },
    { id: "u2", name: "Jane Smith",  username: "@janesmith" },
    { id: "u3", name: "Mike Wilson", username: "@mikewilson" },
    { id: "u4", name: "Sarah Connor",username: "@sarahc" },
    { id: "u5", name: "Alex Kumar",  username: "@alexk" },
  ]
  const filteredUsers = mockUsers.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase())
  )
  const toggleUser = (id: string) =>
    setSelectedUsers(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )

  const clearForm = () => {
    setMessage(""); setInlineButtons([]); setSelectedUsers([])
    setMediaType("none"); setMediaUrl(""); setScheduleEnabled(false); setScheduledAt("")
  }

  // copy helper
  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // resend — prefills form
  const handleResend = (b: Broadcast) => {
    setMessage(b.message)
    setMediaType((b.media_type as "none" | "image" | "video") ?? "none")
    setMediaUrl(b.media_url ?? "")
    setInlineButtons(Array.isArray(b.buttons) ? b.buttons as BroadcastButton[] : [])
    setBroadcastType(b.target_type as "all" | "specific")
    setSelectedUsers(b.target_users ?? [])
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  // delete broadcast — called from confirm modal
  const handleDelete = async () => {
    if (!deleteBroadcast) return
    setDeleteLoading(true)
    const { error: err } = await supabase.from("broadcasts").delete().eq("id", deleteBroadcast.id)
    setDeleteLoading(false)
    if (!err) {
      setHistory(prev => prev.filter(b => b.id !== deleteBroadcast.id))
      setDeleteBroadcast(null)
    }
  }

  // send / schedule broadcast
  const handleSend = async () => {
    if (!message.trim()) { setError("Message cannot be empty."); return }
    if (broadcastType === "specific" && selectedUsers.length === 0) {
      setError("Select at least one user for specific broadcast."); return
    }
    setSending(true); setError(null)

    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (!user || authErr) { setError("Not authenticated. Please log in again."); setSending(false); return }

    const payload = {
      user_id:      user.id,
      message:      message.trim(),
      media_type:   mediaType === "none" ? null : mediaType,
      media_url:    mediaType !== "none" && mediaUrl ? mediaUrl : null,
      buttons:      inlineButtons,
      target_type:  broadcastType,
      target_users: broadcastType === "specific" ? selectedUsers : [],
      status:       scheduleEnabled && scheduledAt ? "scheduled" : "sent",
      sent_count:   broadcastType === "all" ? (userCount ?? 0) : selectedUsers.length,
      failed_count: 0,
      scheduled_at: scheduleEnabled && scheduledAt ? new Date(scheduledAt).toISOString() : null,
      sent_at:      scheduleEnabled ? null : new Date().toISOString(),
    }

    const { error: err } = await supabase.from("broadcasts").insert([payload])
    setSending(false)

    if (err) { setError(err.message); return }

    setSuccessMsg(scheduleEnabled ? "Broadcast scheduled successfully!" : "Broadcast sent successfully!")
    setTimeout(() => setSuccessMsg(null), 3000)
    clearForm()
    fetchHistory()
  }

  return (
    <>
    {/* View modal */}
    <AnimatePresence>
      {viewBroadcast && (
        <ViewModal broadcast={viewBroadcast} onClose={() => setViewBroadcast(null)} />
      )}
    </AnimatePresence>

    {/* Delete confirm modal */}
    <AnimatePresence>
      {deleteBroadcast && (
        <DeleteModal
          broadcast={deleteBroadcast}
          onConfirm={handleDelete}
          onClose={() => setDeleteBroadcast(null)}
          loading={deleteLoading}
        />
      )}
    </AnimatePresence>

    <div className="p-2 space-y-3">
      {/* Error / Success banners */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 p-2 bg-red-500/10 border border-red-500/30 rounded-sm"
          >
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span className="text-xs text-red-400 flex-1">{error}</span>
            <button onClick={() => setError(null)}><X className="w-3.5 h-3.5 text-red-400" /></button>
          </motion.div>
        )}
        {successMsg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="flex items-center gap-2 p-2 bg-green-500/10 border border-green-500/30 rounded-sm"
          >
            <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
            <span className="text-xs text-green-400">{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* ── left: compose ──────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-3">

          {/* Broadcast Type */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <SettingsCard
              title="Broadcast Type"
              description="Choose who will receive your message"
              icon={<Send className="w-4 h-4 text-primary" />}
            >
              <div className="grid grid-cols-2 gap-2">
                {([
                  {
                    type: "all",
                    label: "All Users",
                    sub: userCount === null
                      ? "Loading..."
                      : userCount === 0
                        ? "No users yet"
                        : `${userCount.toLocaleString()} user${userCount === 1 ? "" : "s"}`,
                    icon: Users,
                  },
                  { type: "specific", label: "Specific Users", sub: "Select users", icon: User },
                ] as const).map(item => (
                  <motion.button
                    key={item.type}
                    onClick={() => setBroadcastType(item.type)}
                    className={`p-3 rounded-sm border text-center transition-all ${
                      broadcastType === item.type
                        ? "border-primary bg-primary/10 violet-glow-sm"
                        : "border-border/50 hover:border-primary/30 hover:bg-accent/30"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <item.icon className={`w-5 h-5 mx-auto mb-1.5 ${
                      broadcastType === item.type ? "text-primary" : "text-muted-foreground"
                    }`} />
                    <p className={`text-xs font-medium ${
                      broadcastType === item.type ? "text-foreground" : "text-muted-foreground"
                    }`}>{item.label}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{item.sub}</p>
                  </motion.button>
                ))}
              </div>

              {/* Specific user selector */}
              <AnimatePresence>
                {broadcastType === "specific" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 space-y-2 overflow-hidden"
                  >
                    <div ref={userDropRef} className="relative">
                      <div className="relative">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input
                          placeholder="Search users by name or username…"
                          value={userSearch}
                          onChange={e => setUserSearch(e.target.value)}
                          onFocus={() => setShowUserDrop(true)}
                          className="pl-7 pr-7 h-8 text-xs bg-background border-border/50"
                        />
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                      </div>
                      <AnimatePresence>
                        {showUserDrop && filteredUsers.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="absolute left-0 right-0 top-full mt-1 bg-card border border-border/50 rounded-sm max-h-36 overflow-y-auto z-50 shadow-xl"
                            style={{ boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }}
                          >
                            {filteredUsers.map(user => (
                              <button
                                key={user.id}
                                onClick={() => { toggleUser(user.id); setUserSearch("") }}
                                className={`w-full flex items-center gap-2 p-2 hover:bg-accent/50 transition-colors ${
                                  selectedUsers.includes(user.id) ? "bg-primary/10" : ""
                                }`}
                              >
                                <div className="w-6 h-6 rounded-sm bg-primary/20 flex items-center justify-center shrink-0">
                                  <span className="text-[10px] font-bold text-primary">
                                    {user.name.slice(0, 2).toUpperCase()}
                                  </span>
                                </div>
                                <div className="flex-1 text-left min-w-0">
                                  <p className="text-xs font-medium text-foreground truncate">{user.name}</p>
                                  <p className="text-[10px] text-muted-foreground">{user.username}</p>
                                </div>
                                {selectedUsers.includes(user.id) && (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                )}
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Selected chips */}
                    {selectedUsers.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {selectedUsers.map(uid => {
                          const u = mockUsers.find(x => x.id === uid)
                          return (
                            <span
                              key={uid}
                              className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-sm text-[10px]"
                            >
                              {u?.name}
                              <button onClick={() => toggleUser(uid)} className="hover:text-primary/60">
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          )
                        })}
                        <button
                          onClick={() => setSelectedUsers([])}
                          className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                        >
                          Clear all
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Message */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <SettingsCard title="Message" description="Compose your broadcast message">
              <textarea
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Type your message… You can use HTML formatting: <b>bold</b>, <i>italic</i>, <code>code</code>, <a href='…'>link</a>"
                className="w-full h-32 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all"
              />
              <div className="flex items-center justify-between mt-1.5">
                <span className={`text-[10px] ${message.length > 4000 ? "text-red-400" : "text-muted-foreground"}`}>
                  {message.length} / 4096
                </span>
                <div className="flex gap-1">
                  {["<b>", "<i>", "<code>"].map(tag => (
                    <button
                      key={tag}
                      onClick={() => setMessage(prev => prev + tag)}
                      className="px-1.5 py-0.5 text-[10px] bg-muted hover:bg-muted/80 rounded-sm text-muted-foreground font-mono transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Media */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <SettingsCard
              title="Media Attachment"
              description="Attach an image or video to your message"
              icon={<ImageIcon className="w-4 h-4 text-primary" />}
            >
              <div className="grid grid-cols-3 gap-2 mb-2">
                {([
                  { type: "none",  label: "No Media",  icon: XCircle   },
                  { type: "image", label: "Image",     icon: ImageIcon },
                  { type: "video", label: "Video",     icon: Video     },
                ] as const).map(item => (
                  <motion.button
                    key={item.type}
                    onClick={() => setMediaType(item.type)}
                    className={`p-2 rounded-sm border text-center transition-all ${
                      mediaType === item.type
                        ? "border-primary bg-primary/10"
                        : "border-border/50 hover:border-primary/30 hover:bg-accent/30"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <item.icon className={`w-4 h-4 mx-auto mb-0.5 ${
                      mediaType === item.type ? "text-primary" : "text-muted-foreground"
                    }`} />
                    <p className={`text-[10px] font-medium ${
                      mediaType === item.type ? "text-foreground" : "text-muted-foreground"
                    }`}>{item.label}</p>
                  </motion.button>
                ))}
              </div>

              <AnimatePresence>
                {mediaType !== "none" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2"
                  >
                    <Input
                      placeholder={`Paste ${mediaType} URL…`}
                      value={mediaUrl}
                      onChange={e => setMediaUrl(e.target.value)}
                      className="h-8 text-xs bg-background border-border/50"
                    />
                    {mediaUrl && mediaType === "image" && (
                      <div className="relative aspect-video rounded-sm overflow-hidden bg-muted border border-border/50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={mediaUrl}
                          alt="preview"
                          className="w-full h-full object-cover"
                          onError={e => { (e.target as HTMLImageElement).style.display = "none" }}
                        />
                        <button
                          onClick={() => { setMediaUrl(""); setMediaType("none") }}
                          className="absolute top-1 right-1 p-0.5 bg-black/60 rounded-sm hover:bg-black/80 transition-colors"
                        >
                          <X className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    )}
                    {mediaUrl && mediaType === "video" && (
                      <div className="flex items-center gap-2 p-2 bg-background border border-border/50 rounded-sm">
                        <Video className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-[10px] text-muted-foreground truncate flex-1">{mediaUrl}</span>
                        <button onClick={() => { setMediaUrl(""); setMediaType("none") }}>
                          <X className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Inline Buttons */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <SettingsCard
              title="Inline Buttons"
              description="Add clickable buttons below your message"
              icon={<Link2 className="w-4 h-4 text-primary" />}
            >
              <div className="space-y-2">
                <AnimatePresence>
                  {inlineButtons.map((btn, i) => (
                    <motion.div
                      key={btn.id}
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-[10px] text-muted-foreground w-4 shrink-0">{i + 1}.</span>
                      <Input
                        placeholder="Button label"
                        value={btn.text}
                        onChange={e => updateBtn(btn.id, "text", e.target.value)}
                        className="flex-1 h-7 text-xs bg-background border-border/50"
                      />
                      <Input
                        placeholder="https://…"
                        value={btn.url}
                        onChange={e => updateBtn(btn.id, "url", e.target.value)}
                        className="flex-1 h-7 text-xs bg-background border-border/50"
                      />
                      <motion.button
                        onClick={() => removeBtn(btn.id)}
                        className="p-1.5 hover:bg-destructive/10 rounded-sm transition-colors shrink-0"
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </motion.button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                <motion.button
                  onClick={addBtn}
                  className="w-full flex items-center justify-center gap-1.5 p-2 border border-dashed border-border/50 rounded-sm hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Add Button</span>
                </motion.button>

                {inlineButtons.length > 0 && (
                  <div className="pt-1">
                    <p className="text-[10px] text-muted-foreground mb-1">Preview:</p>
                    <div className="flex flex-wrap gap-1">
                      {inlineButtons.filter(b => b.text).map(b => (
                        <span key={b.id} className="px-2.5 py-1 bg-primary/10 border border-primary/20 text-primary text-[10px] rounded-sm">
                          {b.text}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </SettingsCard>
          </motion.div>

          {/* Options */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <SettingsCard title="Options">
              <SettingsRow label="Enable Link Preview" description="Show preview card for URLs in message">
                <ToggleSwitch checked={enablePreview} onCheckedChange={setEnablePreview} />
              </SettingsRow>
              <SettingsRow label="Schedule Broadcast" description="Send message at a specific date &amp; time">
                <ToggleSwitch checked={scheduleEnabled} onCheckedChange={setScheduleEnabled} />
              </SettingsRow>
              <AnimatePresence>
                {scheduleEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-2 overflow-hidden"
                  >
                    <div className="relative">
                      <Calendar className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                      <Input
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={e => setScheduledAt(e.target.value)}
                        className="pl-7 h-8 text-xs bg-background border-border/50"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            className="flex gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            <motion.button
              onClick={clearForm}
              className="flex-1 flex items-center justify-center gap-1.5 h-9 border border-border/50 rounded-sm text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground transition-all"
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </motion.button>

            <motion.button
              onClick={handleSend}
              disabled={sending || !message.trim()}
              className="flex-2 flex-1 flex items-center justify-center gap-1.5 h-9 bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground rounded-sm text-xs font-medium transition-all violet-glow-sm px-4"
              whileHover={{ scale: sending ? 1 : 1.01 }}
              whileTap={{ scale: sending ? 1 : 0.98 }}
            >
              {sending
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending…</>
                : scheduleEnabled
                  ? <><Calendar className="w-3.5 h-3.5" /> Schedule</>
                  : <><Send className="w-3.5 h-3.5" /> Send Now</>
              }
            </motion.button>
          </motion.div>
        </div>

        {/* ── right: history + stats ──────────────────────────────────── */}
        <div className="space-y-3">

          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <SettingsCard title="Statistics" icon={<BadgeCheck className="w-4 h-4 text-primary" />}>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Total Sent",   value: totalSent.toString() },
                  { label: "This Week",    value: thisWeek.toString() },
                  { label: "Success Rate", value: `${successRate}%` },
                  { label: "Avg. Reach",   value: avgReach > 999 ? `${(avgReach / 1000).toFixed(1)}K` : avgReach.toString() },
                ].map(stat => (
                  <div key={stat.label} className="p-2 bg-background border border-border/50 rounded-sm text-center">
                    <p className="text-sm font-semibold text-foreground">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>

          {/* History */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <SettingsCard
              title="Broadcast History"
              description="Recent broadcasts"
              icon={<Clock className="w-4 h-4 text-primary" />}
              action={
                <motion.button
                  onClick={fetchHistory}
                  className="p-1 hover:bg-accent rounded-sm transition-colors"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9, rotate: 180 }}
                >
                  <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
                </motion.button>
              }
            >
              {loadingHistory ? (
                <div className="space-y-2">
                  {[1, 2, 3].map(i => (
                    <div key={i} className="p-2 bg-background border border-border/50 rounded-sm animate-pulse">
                      <div className="h-3 bg-muted rounded-sm w-3/4 mb-2" />
                      <div className="h-2 bg-muted rounded-sm w-1/2" />
                    </div>
                  ))}
                </div>
              ) : history.length === 0 ? (
                <div className="py-8 text-center">
                  <Send className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No broadcasts yet</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
                  {history.map(item => (
                    <motion.div
                      key={item.id}
                      className="p-2 bg-background border border-border/50 rounded-sm hover:border-border transition-colors"
                      whileHover={{ scale: 1.005 }}
                    >
                      <div className="flex items-start justify-between gap-1.5 mb-1.5">
                        <p className="text-xs text-foreground line-clamp-2 flex-1 leading-relaxed">
                          {item.message}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <StatusBadge status={item.status} />
                          <HistoryMenu
                            broadcast={item}
                            onDelete={(b) => setDeleteBroadcast(b)}
                            onResend={handleResend}
                            onCopy={handleCopy}
                            onView={(b) => setViewBroadcast(b)}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 text-[10px] text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-0.5">
                          {item.target_type === "all"
                            ? <Users className="w-3 h-3" />
                            : <User className="w-3 h-3" />}
                          {item.sent_count.toLocaleString()}
                        </span>
                        {(item.media_type && item.media_type !== "none") && (
                          <span className="flex items-center gap-0.5">
                            {item.media_type === "image"
                              ? <ImageIcon className="w-3 h-3" />
                              : <Video className="w-3 h-3" />}
                            {item.media_type}
                          </span>
                        )}
                        {Array.isArray(item.buttons) && item.buttons.length > 0 && (
                          <span className="flex items-center gap-0.5">
                            <Link2 className="w-3 h-3" />
                            {item.buttons.length} btn{item.buttons.length > 1 ? "s" : ""}
                          </span>
                        )}
                        <span className="ml-auto">{timeAgo(item.created_at)}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </SettingsCard>
          </motion.div>

          {/* Copy feedback toast */}
          <AnimatePresence>
            {copied && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="fixed bottom-4 right-4 flex items-center gap-2 px-3 py-2 bg-card border border-border/60 rounded-sm shadow-xl z-[9999] text-xs text-foreground"
              >
                <Check className="w-3.5 h-3.5 text-green-400" />
                Message copied!
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
    </>
  )
}
