"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useCallback, useRef } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { ToggleSwitch } from "@/components/toggle-switch"
import { createClient } from "@/lib/supabase/client"
import type { Broadcast, BroadcastButton } from "@/lib/types/database"
import {
  Send, Users, User, ImageIcon, Video, Link2, Plus, Trash2,
  Eye, Clock, CheckCircle, XCircle, MoreVertical, RefreshCw,
  AlertCircle, Loader2, Calendar, Copy, Check, X, ExternalLink,
  Repeat, Timer, MessageSquare, Zap, BarChart3, Search
} from "lucide-react"
import { Input } from "@/components/ui/input"

// Helper function
function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function BroadcastPage() {
  const supabase = createClient()

  // Telegram user type for picker
  interface TelegramUserPick {
    id: string
    telegram_id: number
    first_name: string
    last_name: string | null
    username: string | null
  }

  // Form state
  const [message, setMessage] = useState("")
  const [mediaType, setMediaType] = useState<"none" | "image" | "video">("none")
  const [mediaUrl, setMediaUrl] = useState("")
  const [broadcastType, setBroadcastType] = useState<"all" | "specific">("all")
  const [selectedUsers, setSelectedUsers] = useState<number[]>([])
  const [inlineButtons, setInlineButtons] = useState<BroadcastButton[]>([])

  // Specific user picker state
  const [allTelegramUsers, setAllTelegramUsers] = useState<TelegramUserPick[]>([])
  const [userSearch, setUserSearch] = useState("")
  const [usersLoading, setUsersLoading] = useState(false)

  // Schedule state
  const [scheduleEnabled, setScheduleEnabled] = useState(false)
  const [scheduledAt, setScheduledAt] = useState("")

  // Auto-delete state
  const [autoDeleteEnabled, setAutoDeleteEnabled] = useState(false)
  const [scheduledDeleteAt, setScheduledDeleteAt] = useState("")

  // Recurring state
  const [recurringEnabled, setRecurringEnabled] = useState(false)
  const [recurring, setRecurring] = useState<"none" | "daily" | "weekly" | "monthly">("none")

  // Data state
  const [history, setHistory] = useState<Broadcast[]>([])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null)
  const [userCount, setUserCount] = useState<number | null>(null)

  // Modal state
  const [viewBroadcast, setViewBroadcast] = useState<Broadcast | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Broadcast | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  // Fetch history
  const fetchHistory = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }
    const { data } = await supabase
      .from("broadcasts")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50)
    if (data) setHistory(data as Broadcast[])
    setLoading(false)
  }, [supabase])

  // Fetch all telegram users for specific picker
  const fetchAllTelegramUsers = useCallback(async () => {
    setUsersLoading(true)
    try {
      const res = await fetch("/api/telegram/users?limit=1000")
      if (res.ok) {
        const json = await res.json()
        setAllTelegramUsers(json.users ?? [])
      }
    } catch {
      setAllTelegramUsers([])
    }
    setUsersLoading(false)
  }, [])

  // When switching to specific, load users
  const handleBroadcastTypeChange = (type: "all" | "specific") => {
    setBroadcastType(type)
    setSelectedUsers([])
    if (type === "specific" && allTelegramUsers.length === 0) {
      fetchAllTelegramUsers()
    }
  }

  // Fetch telegram user count (real broadcast targets)
  const fetchUserCount = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/users")
      if (res.ok) {
        const json = await res.json()
        setUserCount(json.count ?? 0)
      }
    } catch {
      setUserCount(0)
    }
  }, [])

  useEffect(() => {
    fetchHistory()
    fetchUserCount()
  }, [fetchHistory, fetchUserCount])

  // Handle send
  const handleSend = async () => {
    if (!message.trim()) { showToast("error", "Message cannot be empty."); return }
    if (broadcastType === "specific" && selectedUsers.length === 0) {
      showToast("error", "Select at least one user."); return
    }
    setSending(true)

    const { data: { user }, error: authErr } = await supabase.auth.getUser()
    if (!user || authErr) { showToast("error", "Not authenticated."); setSending(false); return }

    const isScheduled = scheduleEnabled && !!scheduledAt

    // 1. Insert broadcast record
    const payload = {
      user_id:              user.id,
      message:              message.trim(),
      media_type:           mediaType === "none" ? null : mediaType,
      media_url:            mediaType !== "none" && mediaUrl ? mediaUrl : null,
      buttons:              inlineButtons,
      target_type:          broadcastType,
      target_users:         broadcastType === "specific" ? selectedUsers : [],
      status:               isScheduled ? "scheduled" : "pending",
      recurring:            recurringEnabled ? recurring : "none",
      sent_count:           0,
      failed_count:         0,
      scheduled_at:         isScheduled ? new Date(scheduledAt).toISOString() : null,
      scheduled_delete_at:  autoDeleteEnabled && scheduledDeleteAt ? new Date(scheduledDeleteAt).toISOString() : null,
      sent_at:              isScheduled ? null : new Date().toISOString(),
    }

    const { data: insertedBroadcast, error: insertErr } = await supabase
      .from("broadcasts")
      .insert([payload])
      .select()
      .single()

    if (insertErr || !insertedBroadcast) {
      showToast("error", "Failed to create broadcast record: " + (insertErr?.message ?? "unknown"))
      setSending(false)
      return
    }

    // 2. If not scheduled, send immediately via API
    if (!isScheduled) {
      try {
        const res = await fetch("/api/telegram/broadcast", {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({
            broadcast_id:         insertedBroadcast.id,
            message:              message.trim(),
            media_type:           mediaType === "none" ? null : mediaType,
            media_url:            mediaType !== "none" && mediaUrl ? mediaUrl : null,
            buttons:              inlineButtons,
            target_type:          broadcastType,
            target_telegram_ids:  broadcastType === "specific" ? selectedUsers : [],
          }),
        })
        const result = await res.json()
        if (result.ok) {
          if (result.total === 0) {
            showToast("error", "No telegram users found. Users must /start the bot first.")
          } else {
            const failedNote = result.failed > 0 ? `, ${result.failed} failed (blocked/inactive)` : ""
            showToast("success", `Sent to ${result.sent.toLocaleString()} / ${result.total.toLocaleString()} users${failedNote}.`)
          }
        } else {
          showToast("error", result.error || "Broadcast failed.")
        }
      } catch {
        showToast("error", "Network error sending broadcast.")
      }
    } else {
      showToast("success", `Broadcast scheduled for ${new Date(scheduledAt).toLocaleString()}.`)
    }

    // 3. Reset form
    setMessage("")
    setMediaType("none")
    setMediaUrl("")
    setInlineButtons([])
    setScheduleEnabled(false)
    setScheduledAt("")
    setAutoDeleteEnabled(false)
    setScheduledDeleteAt("")
    setRecurringEnabled(false)
    setRecurring("none")
    setSending(false)
    fetchHistory()
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    const { error } = await supabase.from("broadcasts").delete().eq("id", deleteTarget.id)
    setDeleteLoading(false)
    if (!error) {
      setHistory(prev => prev.filter(b => b.id !== deleteTarget.id))
      setDeleteTarget(null)
      showToast("success", "Broadcast deleted.")
    } else {
      showToast("error", "Failed to delete.")
    }
  }

  // Handle resend
  const handleResend = (b: Broadcast) => {
    setMessage(b.message)
    setMediaType((b.media_type as "none" | "image" | "video") || "none")
    setMediaUrl(b.media_url || "")
    setInlineButtons(Array.isArray(b.buttons) ? b.buttons : [])
    showToast("success", "Message loaded for resend.")
  }

  // Handle copy
  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text)
    showToast("success", "Copied to clipboard!")
  }

  // Add button
  const addButton = () => {
    if (inlineButtons.length >= 3) return
    setInlineButtons([...inlineButtons, { id: crypto.randomUUID(), text: "", url: "" }])
  }

  // Stats
  const totalSent = history.filter(b => b.status === "sent").length
  const scheduled = history.filter(b => b.status === "scheduled").length
  const totalReach = history.reduce((acc, b) => acc + b.sent_count, 0)
  const recurring_count = history.filter(b => b.recurring && b.recurring !== "none").length

  if (loading) {
    return (
      <div className="p-2 grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-32 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="h-32 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className={`fixed top-4 right-4 z-[9999] p-2 rounded-sm border flex items-center gap-2 text-xs ${
              toast.type === "success"
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : "bg-destructive/10 border-destructive/30 text-destructive"
            }`}
          >
            {toast.type === "success" ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* View Modal */}
      <AnimatePresence>
        {viewBroadcast && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-2"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setViewBroadcast(null)}
          >
            <motion.div
              className="w-full max-w-md bg-card border border-border/60 rounded-sm shadow-2xl overflow-hidden"
              initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.94, y: 12 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-2 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <Send className="w-4 h-4 text-primary" />
                  <span className="text-xs font-semibold">Broadcast Details</span>
                </div>
                <button onClick={() => setViewBroadcast(null)} className="p-1 hover:bg-accent rounded-sm">
                  <X className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="p-2 space-y-2 max-h-[70vh] overflow-y-auto">
                <div className="p-2 bg-background border border-border/50 rounded-sm">
                  <p className="text-[10px] text-muted-foreground mb-1">Message</p>
                  <p className="text-xs text-foreground whitespace-pre-wrap">{viewBroadcast.message}</p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2 bg-background border border-border/50 rounded-sm">
                    <p className="text-[10px] text-muted-foreground">Status</p>
                    <p className={`text-xs font-medium ${viewBroadcast.status === "sent" ? "text-green-400" : viewBroadcast.status === "scheduled" ? "text-yellow-400" : "text-muted-foreground"}`}>
                      {viewBroadcast.status}
                    </p>
                  </div>
                  <div className="p-2 bg-background border border-border/50 rounded-sm">
                    <p className="text-[10px] text-muted-foreground">Reach</p>
                    <p className="text-xs font-medium text-foreground">{viewBroadcast.sent_count.toLocaleString()}</p>
                  </div>
                  <div className="p-2 bg-background border border-border/50 rounded-sm">
                    <p className="text-[10px] text-muted-foreground">Recurring</p>
                    <p className="text-xs font-medium text-foreground capitalize">{viewBroadcast.recurring || "None"}</p>
                  </div>
                  <div className="p-2 bg-background border border-border/50 rounded-sm">
                    <p className="text-[10px] text-muted-foreground">Created</p>
                    <p className="text-xs font-medium text-foreground">{new Date(viewBroadcast.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                {viewBroadcast.scheduled_at && (
                  <div className="p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-sm flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-yellow-400" />
                    <div>
                      <p className="text-[10px] text-yellow-400">Scheduled for</p>
                      <p className="text-xs text-foreground">{new Date(viewBroadcast.scheduled_at).toLocaleString()}</p>
                    </div>
                  </div>
                )}
                {viewBroadcast.scheduled_delete_at && (
                  <div className="p-2 bg-red-500/10 border border-red-500/20 rounded-sm flex items-center gap-2">
                    <Timer className="w-3.5 h-3.5 text-red-400" />
                    <div>
                      <p className="text-[10px] text-red-400">Auto-delete at</p>
                      <p className="text-xs text-foreground">{new Date(viewBroadcast.scheduled_delete_at).toLocaleString()}</p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998] flex items-center justify-center p-2"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setDeleteTarget(null)}
          >
            <motion.div
              className="w-full max-w-sm bg-card border border-border/60 rounded-sm shadow-2xl p-3"
              initial={{ scale: 0.94, y: 12 }} animate={{ scale: 1, y: 0 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start gap-2 mb-3">
                <div className="w-8 h-8 rounded-sm bg-red-500/15 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4 text-red-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Delete Broadcast</p>
                  <p className="text-xs text-muted-foreground">This cannot be undone.</p>
                </div>
              </div>
              <div className="p-2 bg-background border border-border/50 rounded-sm mb-3">
                <p className="text-xs text-foreground line-clamp-2">{deleteTarget.message}</p>
              </div>
              <div className="flex gap-2">
                <GlowButton variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>
                  Cancel
                </GlowButton>
                <GlowButton variant="destructive" className="flex-1" onClick={handleDelete} disabled={deleteLoading}>
                  {deleteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  Delete
                </GlowButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="p-2 space-y-3">
        {/* Stats Row */}
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {[
            { label: "Total Sent", value: totalSent, icon: Send, color: "text-green-500" },
            { label: "Scheduled", value: scheduled, icon: Calendar, color: "text-yellow-500" },
            { label: "Recurring", value: recurring_count, icon: Repeat, color: "text-blue-500" },
            { label: "Total Reach", value: totalReach.toLocaleString(), icon: BarChart3, color: "text-primary" },
          ].map((stat) => (
            <div key={stat.label} className="p-2 bg-card border border-border/50 rounded-sm violet-glow-sm">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-primary/10 rounded-sm">
                  <stat.icon className={`w-3.5 h-3.5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{stat.value}</p>
                  <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {/* Main Compose */}
          <div className="lg:col-span-2 space-y-3">
            {/* Message Compose */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <SettingsCard
                title="Compose Message"
                description="Create your broadcast message"
                icon={<MessageSquare className="w-4 h-4 text-primary" />}
              >
                <div className="space-y-3">
                  <div>
                    <label className="text-[10px] text-muted-foreground mb-1 block">Message</label>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Enter your broadcast message..."
                      className="w-full h-24 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">{message.length}/4096 characters</p>
                  </div>

                  {/* Target Type */}
                  <div>
                    <label className="text-[10px] text-muted-foreground mb-1 block">Target Audience</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { type: "all", label: "All Users", sub: userCount !== null ? `${userCount.toLocaleString()} users` : "Loading...", icon: Users },
                        { type: "specific", label: "Specific Users", sub: selectedUsers.length > 0 ? `${selectedUsers.length} selected` : "Select users", icon: User },
                      ].map(item => (
                        <motion.button
                          key={item.type}
                          onClick={() => handleBroadcastTypeChange(item.type as "all" | "specific")}
                          className={`p-2 rounded-sm border transition-all text-left ${
                            broadcastType === item.type
                              ? "border-primary bg-primary/10"
                              : "border-border/50 hover:border-primary/30"
                          }`}
                          whileTap={{ scale: 0.98 }}
                        >
                          <div className="flex items-center gap-2">
                            <item.icon className={`w-4 h-4 ${broadcastType === item.type ? "text-primary" : "text-muted-foreground"}`} />
                            <div>
                              <p className={`text-xs font-medium ${broadcastType === item.type ? "text-foreground" : "text-muted-foreground"}`}>{item.label}</p>
                              <p className="text-[10px] text-muted-foreground">{item.sub}</p>
                            </div>
                          </div>
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Specific User Picker */}
                  <AnimatePresence>
                    {broadcastType === "specific" && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="border border-border/50 rounded-sm overflow-hidden">
                          {/* Search + header */}
                          <div className="p-2 border-b border-border/50 bg-background/60 flex items-center justify-between gap-2">
                            <div className="relative flex-1">
                              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground" />
                              <input
                                value={userSearch}
                                onChange={e => setUserSearch(e.target.value)}
                                placeholder="Search users..."
                                className="w-full h-7 pl-6 pr-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                              />
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {selectedUsers.length > 0 && (
                                <span className="text-[10px] text-primary font-medium">{selectedUsers.length} selected</span>
                              )}
                              {selectedUsers.length > 0 && (
                                <button
                                  onClick={() => setSelectedUsers([])}
                                  className="text-[10px] text-muted-foreground hover:text-destructive transition-colors"
                                >
                                  Clear
                                </button>
                              )}
                              {allTelegramUsers.length > 0 && (
                                <button
                                  onClick={() => {
                                    const filtered = allTelegramUsers.filter(u =>
                                      !userSearch ||
                                      `${u.first_name} ${u.last_name ?? ""} ${u.username ?? ""}`.toLowerCase().includes(userSearch.toLowerCase())
                                    )
                                    const filteredIds = filtered.map(u => u.telegram_id)
                                    const allSelected = filteredIds.every(id => selectedUsers.includes(id))
                                    if (allSelected) {
                                      setSelectedUsers(prev => prev.filter(id => !filteredIds.includes(id)))
                                    } else {
                                      setSelectedUsers(prev => [...new Set([...prev, ...filteredIds])])
                                    }
                                  }}
                                  className="text-[10px] text-primary hover:underline transition-colors"
                                >
                                  {allTelegramUsers
                                    .filter(u => !userSearch || `${u.first_name} ${u.last_name ?? ""} ${u.username ?? ""}`.toLowerCase().includes(userSearch.toLowerCase()))
                                    .every(u => selectedUsers.includes(u.telegram_id))
                                    ? "Deselect all"
                                    : "Select all"}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* User list */}
                          <div className="max-h-48 overflow-y-auto">
                            {usersLoading ? (
                              <div className="flex items-center justify-center py-6">
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                <span className="text-xs text-muted-foreground ml-2">Loading users...</span>
                              </div>
                            ) : allTelegramUsers.length === 0 ? (
                              <div className="flex flex-col items-center justify-center py-6 gap-1">
                                <Users className="w-6 h-6 text-muted-foreground/40" />
                                <p className="text-xs text-muted-foreground">No users found</p>
                                <p className="text-[10px] text-muted-foreground/60">Users appear after they start the bot</p>
                              </div>
                            ) : (
                              allTelegramUsers
                                .filter(u =>
                                  !userSearch ||
                                  `${u.first_name} ${u.last_name ?? ""} ${u.username ?? ""}`.toLowerCase().includes(userSearch.toLowerCase())
                                )
                                .map(u => {
                                  const isSelected = selectedUsers.includes(u.telegram_id)
                                  const displayName = [u.first_name, u.last_name].filter(Boolean).join(" ")
                                  return (
                                    <button
                                      key={u.id}
                                      onClick={() =>
                                        setSelectedUsers(prev =>
                                          isSelected
                                            ? prev.filter(id => id !== u.telegram_id)
                                            : [...prev, u.telegram_id]
                                        )
                                      }
                                      className={`w-full flex items-center gap-2 px-3 py-2 text-left transition-colors border-b border-border/30 last:border-0 ${
                                        isSelected ? "bg-primary/10" : "hover:bg-accent/50"
                                      }`}
                                    >
                                      {/* Avatar initials */}
                                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold shrink-0 ${
                                        isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                      }`}>
                                        {isSelected
                                          ? <Check className="w-3 h-3" />
                                          : u.first_name.charAt(0).toUpperCase()}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <p className={`text-xs font-medium truncate ${isSelected ? "text-foreground" : "text-muted-foreground"}`}>
                                          {displayName}
                                        </p>
                                        {u.username && (
                                          <p className="text-[10px] text-muted-foreground/70 truncate">@{u.username}</p>
                                        )}
                                      </div>
                                      <span className="text-[10px] text-muted-foreground/50 shrink-0">{u.telegram_id}</span>
                                    </button>
                                  )
                                })
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Media */}
                  <div>
                    <label className="text-[10px] text-muted-foreground mb-1 block">Media (optional)</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { type: "none", label: "None", icon: X },
                        { type: "image", label: "Image", icon: ImageIcon },
                        { type: "video", label: "Video", icon: Video },
                      ].map(item => (
                        <motion.button
                          key={item.type}
                          onClick={() => setMediaType(item.type as "none" | "image" | "video")}
                          className={`p-2 rounded-sm border transition-all flex items-center justify-center gap-1 ${
                            mediaType === item.type
                              ? "border-primary bg-primary/10"
                              : "border-border/50 hover:border-primary/30"
                          }`}
                          whileTap={{ scale: 0.98 }}
                        >
                          <item.icon className={`w-3 h-3 ${mediaType === item.type ? "text-primary" : "text-muted-foreground"}`} />
                          <span className={`text-[10px] ${mediaType === item.type ? "text-foreground" : "text-muted-foreground"}`}>{item.label}</span>
                        </motion.button>
                      ))}
                    </div>
                    <AnimatePresence>
                      {mediaType !== "none" && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2"
                        >
                          <Input
                            placeholder={`Enter ${mediaType} URL...`}
                            value={mediaUrl}
                            onChange={(e) => setMediaUrl(e.target.value)}
                            className="h-8 text-xs bg-background border-border/50"
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Inline Buttons */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] text-muted-foreground">Inline Buttons (max 3)</label>
                      <button
                        onClick={addButton}
                        disabled={inlineButtons.length >= 3}
                        className="text-[10px] text-primary hover:underline disabled:opacity-50 disabled:no-underline flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Add Button
                      </button>
                    </div>
                    {inlineButtons.map((btn, i) => (
                      <div key={btn.id} className="flex gap-1 mb-1">
                        <Input
                          placeholder="Button text"
                          value={btn.text}
                          onChange={(e) => {
                            const updated = [...inlineButtons]
                            updated[i].text = e.target.value
                            setInlineButtons(updated)
                          }}
                          className="h-7 text-xs bg-background border-border/50 flex-1"
                        />
                        <Input
                          placeholder="URL"
                          value={btn.url}
                          onChange={(e) => {
                            const updated = [...inlineButtons]
                            updated[i].url = e.target.value
                            setInlineButtons(updated)
                          }}
                          className="h-7 text-xs bg-background border-border/50 flex-1"
                        />
                        <button
                          onClick={() => setInlineButtons(inlineButtons.filter((_, idx) => idx !== i))}
                          className="p-1.5 hover:bg-destructive/10 rounded-sm"
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </SettingsCard>
            </motion.div>

            {/* Scheduling Settings */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <SettingsCard
                title="Scheduling Options"
                description="Set up scheduled and recurring broadcasts"
                icon={<Calendar className="w-4 h-4 text-yellow-500" />}
              >
                {/* Schedule Send */}
                <SettingsRow label="Schedule for Later" description="Send at a specific date and time">
                  <ToggleSwitch checked={scheduleEnabled} onCheckedChange={setScheduleEnabled} />
                </SettingsRow>
                <AnimatePresence>
                  {scheduleEnabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2"
                    >
                      <Input
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Auto Delete */}
                <SettingsRow label="Auto-Delete" description="Automatically delete after specified time">
                  <ToggleSwitch checked={autoDeleteEnabled} onCheckedChange={setAutoDeleteEnabled} />
                </SettingsRow>
                <AnimatePresence>
                  {autoDeleteEnabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2"
                    >
                      <Input
                        type="datetime-local"
                        value={scheduledDeleteAt}
                        onChange={(e) => setScheduledDeleteAt(e.target.value)}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Recurring */}
                <SettingsRow label="Recurring Broadcast" description="Automatically repeat this broadcast">
                  <ToggleSwitch checked={recurringEnabled} onCheckedChange={(v) => {
                    setRecurringEnabled(v)
                    if (!v) setRecurring("none")
                  }} />
                </SettingsRow>
                <AnimatePresence>
                  {recurringEnabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-2"
                    >
                      <div className="grid grid-cols-3 gap-2">
                        {(["daily", "weekly", "monthly"] as const).map(r => (
                          <motion.button
                            key={r}
                            onClick={() => setRecurring(r)}
                            className={`p-2 rounded-sm border transition-all text-center ${
                              recurring === r
                                ? "border-primary bg-primary/10"
                                : "border-border/50 hover:border-primary/30"
                            }`}
                            whileTap={{ scale: 0.98 }}
                          >
                            <span className={`text-xs capitalize ${recurring === r ? "text-foreground" : "text-muted-foreground"}`}>{r}</span>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </SettingsCard>
            </motion.div>

            {/* Send Button */}
            <motion.div className="flex flex-col gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
              {sending && (
                <div className="p-2 bg-primary/10 border border-primary/20 rounded-sm flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-primary">Broadcasting in progress...</p>
                    <p className="text-[10px] text-muted-foreground">
                      Sending to {broadcastType === "specific" ? `${selectedUsers.length} selected` : `${userCount?.toLocaleString() ?? "all"}`} users in batches. Please wait.
                    </p>
                  </div>
                </div>
              )}
              <div className="flex justify-end">
                <GlowButton onClick={handleSend} disabled={sending || !message.trim()}>
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {sending ? "Broadcasting..." : scheduleEnabled ? "Schedule Broadcast" : `Send to ${broadcastType === "specific" ? selectedUsers.length : (userCount ?? "all")} users`}
                </GlowButton>
              </div>
            </motion.div>
          </div>

          {/* Right Sidebar - History */}
          <div className="space-y-3">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <SettingsCard
                title="Broadcast History"
                description="Recent broadcasts"
                icon={<Clock className="w-4 h-4 text-primary" />}
              >
                <div className="flex justify-end mb-2">
                  <button onClick={fetchHistory} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>

                {history.length === 0 ? (
                  <div className="text-center py-8">
                    <Send className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">No broadcasts yet</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                    {history.map((item, index) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className="p-2 bg-background border border-border/50 rounded-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-foreground line-clamp-2 mb-1">{item.message}</p>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`px-1 py-0.5 text-[9px] rounded-sm border ${
                                item.status === "sent" ? "bg-green-500/10 text-green-400 border-green-500/20" :
                                item.status === "scheduled" ? "bg-yellow-500/10 text-yellow-400 border-yellow-500/20" :
                                "bg-zinc-500/10 text-zinc-400 border-zinc-500/20"
                              }`}>
                                {item.status}
                              </span>
                              {item.recurring && item.recurring !== "none" && (
                                <span className="px-1 py-0.5 text-[9px] bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-sm flex items-center gap-0.5">
                                  <Repeat className="w-2.5 h-2.5" /> {item.recurring}
                                </span>
                              )}
                              <span className="text-[9px] text-muted-foreground">{timeAgo(item.created_at)}</span>
                            </div>
                          </div>
                          <HistoryMenu
                            broadcast={item}
                            onView={() => setViewBroadcast(item)}
                            onCopy={() => handleCopy(item.message)}
                            onResend={() => handleResend(item)}
                            onDelete={() => setDeleteTarget(item)}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </SettingsCard>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  )
}

// History menu component
function HistoryMenu({
  broadcast,
  onView,
  onCopy,
  onResend,
  onDelete
}: {
  broadcast: Broadcast
  onView: () => void
  onCopy: () => void
  onResend: () => void
  onDelete: () => void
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
    { icon: Eye, label: "View Details", color: "text-primary", action: () => { onView(); setOpen(false) } },
    { icon: Copy, label: "Copy Message", color: "text-blue-400", action: () => { onCopy(); setOpen(false) } },
    { icon: Send, label: "Resend", color: "text-green-400", action: () => { onResend(); setOpen(false) } },
    { icon: Trash2, label: "Delete", color: "text-red-400", action: () => { onDelete(); setOpen(false) } },
  ]

  return (
    <div ref={ref} className="relative">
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
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.12 }}
            className="fixed w-36 bg-card border border-border/60 rounded-sm shadow-2xl z-[9999] py-1"
            style={{ top: pos.top, right: pos.right, boxShadow: "0 8px 32px rgba(0,0,0,0.4)" }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                onClick={item.action}
                className="w-full flex items-center gap-2 px-2 py-1.5 hover:bg-accent/60 transition-colors text-left"
              >
                <item.icon className={`w-3 h-3 ${item.color}`} />
                <span className="text-xs text-foreground">{item.label}</span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
