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
  BadgeCheck, ChevronDown, X, ExternalLink, Repeat
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import type { Broadcast, BroadcastButton } from "@/lib/types/database"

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
  return <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded-sm border ${s.cls}`}>{s.label}</span>
}

function RecurringBadge({ recurring }: { recurring?: string }) {
  if (!recurring || recurring === "none") return null
  const map: Record<string, { label: string; cls: string }> = {
    daily:   { label: "Daily",   cls: "bg-blue-500/10 text-blue-400 border-blue-500/20" },
    weekly:  { label: "Weekly",  cls: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20" },
    monthly: { label: "Monthly", cls: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  }
  const r = map[recurring] ?? { label: recurring, cls: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20" }
  return (
    <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded-sm border flex items-center gap-1 ${r.cls}`}>
      <Repeat className="w-2.5 h-2.5" /> {r.label}
    </span>
  )
}

// View Modal
function ViewModal({ broadcast, onClose }: { broadcast: Broadcast; onClose: () => void }) {
  const buttons = Array.isArray(broadcast.buttons) ? broadcast.buttons as BroadcastButton[] : []
  return (
    <motion.div
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-2"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="w-full max-w-md bg-card border border-border/60 rounded-sm shadow-2xl overflow-hidden"
        initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-2 border-b border-border/50">
          <div className="flex items-center gap-2">
            <Send className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold text-foreground">Details</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-accent rounded-sm">
            <X className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>
        <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
          <div className="p-2 bg-background border border-border/50 rounded-sm">
            <p className="text-[10px] text-muted-foreground mb-1 font-medium">Message</p>
            <p className="text-xs text-foreground whitespace-pre-wrap">{broadcast.message}</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-background border border-border/50 rounded-sm">
              <p className="text-[10px] text-muted-foreground mb-0.5">Status</p>
              <StatusBadge status={broadcast.status} />
            </div>
            <div className="p-2 bg-background border border-border/50 rounded-sm">
              <p className="text-[10px] text-muted-foreground mb-0.5">Sent</p>
              <p className="text-xs font-medium text-foreground">{broadcast.sent_count.toLocaleString()}</p>
            </div>
          </div>
          {broadcast.recurring && broadcast.recurring !== "none" && (
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-sm">
              <p className="text-[10px] text-blue-400 font-medium">Recurring</p>
              <p className="text-xs text-foreground capitalize">{broadcast.recurring}</p>
            </div>
          )}
          {broadcast.scheduled_at && (
            <div className="p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-sm">
              <p className="text-[10px] text-yellow-400 font-medium">Send at</p>
              <p className="text-xs text-foreground">{new Date(broadcast.scheduled_at).toLocaleString()}</p>
            </div>
          )}
          {broadcast.scheduled_delete_at && (
            <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-sm">
              <p className="text-[10px] text-red-400 font-medium">Auto-delete at</p>
              <p className="text-xs text-foreground">{new Date(broadcast.scheduled_delete_at).toLocaleString()}</p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}

// Delete Modal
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
        initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-2 mb-3">
          <div className="w-8 h-8 rounded-sm bg-red-500/15 flex items-center justify-center shrink-0">
            <Trash2 className="w-4 h-4 text-red-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Delete Broadcast?</p>
            <p className="text-xs text-muted-foreground mt-0.5">Cannot be undone</p>
          </div>
        </div>
        <div className="p-2 bg-background border border-border/50 rounded-sm mb-3">
          <p className="text-xs text-foreground line-clamp-2">{broadcast.message}</p>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <StatusBadge status={broadcast.status} />
            {broadcast.recurring && broadcast.recurring !== "none" && <RecurringBadge recurring={broadcast.recurring} />}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 h-8 text-xs border border-border/50 rounded-sm text-muted-foreground hover:bg-accent">
            Cancel
          </button>
          <button onClick={onConfirm} disabled={loading}
            className="flex-1 h-8 text-xs bg-red-500/90 hover:bg-red-500 text-white rounded-sm flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

// History Menu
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

  return (
    <div ref={ref} className="relative z-10">
      <button ref={btnRef} onClick={handleOpen} className="p-1 hover:bg-accent rounded-sm">
        <MoreVertical className="w-3.5 h-3.5 text-muted-foreground" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -4 }}
            transition={{ duration: 0.12 }}
            className="fixed w-44 bg-card border border-border/60 rounded-sm shadow-2xl z-[9999] py-1"
            style={{ top: pos.top, right: pos.right, boxShadow: "0 8px 32px rgba(0,0,0,0.45), 0 0 0 1px rgba(168,85,247,0.12)" }}
          >
            {[
              { icon: Eye,    label: "View",  color: "text-primary",    action: () => { onView(broadcast); setOpen(false) } },
              { icon: Copy,   label: "Copy",  color: "text-blue-400",   action: () => { onCopy(broadcast.message); setOpen(false) } },
              { icon: Send,   label: "Resend",color: "text-green-400",  action: () => { onResend(broadcast); setOpen(false) } },
              { icon: Trash2, label: "Delete",color: "text-red-400",    action: () => { onDelete(broadcast); setOpen(false) } },
            ].map((item) => (
              <button key={item.label} onClick={item.action}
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

export default function BroadcastPage() {
  const supabase = createClient()
  const [message, setMessage] = useState("")
  const [mediaType, setMediaType] = useState<"none" | "image" | "video">("none")
  const [mediaUrl, setMediaUrl] = useState("")

  const [scheduleEnabled, setScheduleEnabled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState("")
  const [autoDeleteEnabled, setAutoDeleteEnabled] = useState(false)
  const [scheduledDeleteAt, setScheduledDeleteAt] = useState("")
  const [recurringEnabled, setRecurringEnabled] = useState(false)
  const [recurring, setRecurring] = useState<"none" | "daily" | "weekly" | "monthly">("daily")

  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [history, setHistory] = useState<Broadcast[]>([])
  const [loadingHistory, setLoadingHistory] = useState(true)
  const [viewBroadcast, setViewBroadcast] = useState<Broadcast | null>(null)
  const [deleteBroadcast, setDeleteBroadcast] = useState<Broadcast | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [userCount, setUserCount] = useState<number>(1)

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoadingHistory(false); return }
    const { data } = await supabase.from("broadcasts").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50)
    if (data) setHistory(data as Broadcast[])
    setLoadingHistory(false)
  }, [supabase])

  const fetchUserCount = useCallback(async () => {
    const { data: chanData } = await supabase.from("channels").select("user_id")
    const { data: vidData } = await supabase.from("videos").select("user_id")
    const unique = new Set([
      ...(chanData ?? []).map((r: any) => r.user_id),
      ...(vidData ?? []).map((r: any) => r.user_id),
    ])
    setUserCount(unique.size || 1)
  }, [supabase])

  useEffect(() => { fetchHistory(); fetchUserCount() }, [fetchHistory, fetchUserCount])

  const handleSend = async () => {
    if (!message.trim()) { setError("Message required"); return }
    setSending(true); setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError("Not authenticated"); setSending(false); return }

    const { error: err } = await supabase.from("broadcasts").insert([{
      user_id:            user.id,
      message:            message.trim(),
      media_type:         mediaType === "none" ? null : mediaType,
      media_url:          mediaType !== "none" && mediaUrl ? mediaUrl : null,
      buttons:            [],
      target_type:        "all",
      target_users:       [],
      status:             scheduleEnabled ? "scheduled" : "sent",
      recurring:          recurringEnabled ? recurring : "none",
      sent_count:         userCount,
      failed_count:       0,
      scheduled_at:       scheduleEnabled && scheduledAt ? new Date(scheduledAt).toISOString() : null,
      scheduled_delete_at: autoDeleteEnabled && scheduledDeleteAt ? new Date(scheduledDeleteAt).toISOString() : null,
      sent_at:            scheduleEnabled ? null : new Date().toISOString(),
    }])

    setSending(false)
    if (err) { setError(err.message); return }

    setSuccessMsg("Broadcast scheduled!")
    setTimeout(() => setSuccessMsg(null), 3000)
    setMessage(""); setMediaUrl(""); setScheduleEnabled(false); setAutoDeleteEnabled(false); setRecurringEnabled(false)
    fetchHistory()
  }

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

  const handleResend = (b: Broadcast) => {
    setMessage(b.message)
    setMediaType((b.media_type as any) ?? "none")
    setMediaUrl(b.media_url ?? "")
    if (b.recurring && b.recurring !== "none") {
      setRecurringEnabled(true)
      setRecurring(b.recurring as any)
    }
  }

  return (
    <>
      <AnimatePresence>
        {viewBroadcast && <ViewModal broadcast={viewBroadcast} onClose={() => setViewBroadcast(null)} />}
        {deleteBroadcast && (
          <DeleteModal broadcast={deleteBroadcast} onConfirm={handleDelete} onClose={() => setDeleteBroadcast(null)} loading={deleteLoading} />
        )}
      </AnimatePresence>

      <div className="p-2 space-y-3">
        {/* Compose */}
        <motion.div className="rounded-sm bg-card border border-border/50 p-2 space-y-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Send className="w-4 h-4 text-primary" />
              New Broadcast
            </h3>
            <button onClick={fetchHistory} className="p-1 hover:bg-accent rounded-sm">
              <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </div>

          {error && (
            <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-red-300">{error}</p>
            </div>
          )}
          {successMsg && (
            <div className="p-2 bg-green-500/10 border border-green-500/20 rounded-sm flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0 mt-0.5" />
              <p className="text-xs text-green-300">{successMsg}</p>
            </div>
          )}

          <SettingsCard>
            <SettingsRow label="Message" sublabel="Content to broadcast">
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Enter message..."
                className="w-full h-20 px-2 py-1 text-xs bg-background border border-border/50 rounded-sm text-foreground placeholder-muted-foreground focus:outline-none focus:border-primary"
              />
            </SettingsRow>

            <SettingsRow label="Media" sublabel="Optional image or video">
              <div className="flex gap-2 mb-2">
                {["none", "image", "video"].map((type) => (
                  <button key={type} onClick={() => setMediaType(type as any)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-all ${mediaType === type ? "bg-primary/15 border-primary/50 text-primary" : "border-border/50 bg-background"}`}
                  >
                    {type === "none" ? "None" : type === "image" ? "Image" : "Video"}
                  </button>
                ))}
              </div>
              {mediaType !== "none" && (
                <Input placeholder="Enter URL..." value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className="text-xs" />
              )}
            </SettingsRow>

            <SettingsRow label="Schedule Send" sublabel="Send at specific time">
              <ToggleSwitch checked={scheduleEnabled} onChange={setScheduleEnabled} />
              {scheduleEnabled && (
                <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full mt-2 px-2 py-1 text-xs bg-background border border-border/50 rounded-sm text-foreground focus:outline-none focus:border-primary"
                />
              )}
            </SettingsRow>

            <SettingsRow label="Auto-Delete" sublabel="Remove after time">
              <ToggleSwitch checked={autoDeleteEnabled} onChange={setAutoDeleteEnabled} />
              {autoDeleteEnabled && (
                <input type="datetime-local" value={scheduledDeleteAt} onChange={(e) => setScheduledDeleteAt(e.target.value)}
                  className="w-full mt-2 px-2 py-1 text-xs bg-background border border-border/50 rounded-sm text-foreground focus:outline-none focus:border-primary"
                />
              )}
            </SettingsRow>

            <SettingsRow label="Recurring" sublabel="Auto-post repeatedly">
              <ToggleSwitch checked={recurringEnabled} onChange={setRecurringEnabled} />
              {recurringEnabled && (
                <select value={recurring} onChange={(e) => setRecurring(e.target.value as any)}
                  className="w-full mt-2 px-2 py-1 text-xs bg-background border border-border/50 rounded-sm text-foreground focus:outline-none focus:border-primary"
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              )}
            </SettingsRow>

            <div className="flex gap-2 pt-2">
              <button onClick={handleSend} disabled={sending}
                className="flex-1 h-8 bg-primary hover:bg-primary/90 text-white text-xs rounded-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                {scheduleEnabled ? "Schedule" : "Send"}
              </button>
            </div>
          </SettingsCard>
        </motion.div>

        {/* History */}
        <motion.div className="rounded-sm bg-card border border-border/50 p-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            History
          </h3>
          {loadingHistory ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-zinc-800/50 rounded-sm animate-pulse" />
              ))}
            </div>
          ) : history.length === 0 ? (
            <div className="py-8 text-center">
              <Send className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">No broadcasts yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <div key={item.id} className="p-2 bg-background border border-border/50 rounded-sm flex items-start justify-between hover:border-primary/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground line-clamp-1">{item.message}</p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <StatusBadge status={item.status} />
                      {item.recurring && item.recurring !== "none" && <RecurringBadge recurring={item.recurring} />}
                      <span className="text-[10px] text-muted-foreground">{item.sent_count.toLocaleString()} sent • {timeAgo(item.created_at)}</span>
                    </div>
                  </div>
                  <HistoryMenu broadcast={item} onDelete={(b) => setDeleteBroadcast(b)} onResend={handleResend} onCopy={(msg) => navigator.clipboard.writeText(msg)} onView={(b) => setViewBroadcast(b)} />
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </>
  )
}
