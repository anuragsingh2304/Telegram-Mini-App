"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { GlowButton } from "@/components/glow-button"
import { SettingsField } from "@/components/settings-card"
import type { Channel } from "@/lib/types/database"
import {
  Search, Plus, MoreVertical, Edit, Trash2, Eye, Users,
  Video, ExternalLink, X, CheckCircle2, Loader2, AlertCircle,
  BadgeCheck, TrendingUp, Save, ChevronRight
} from "lucide-react"

function formatNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M"
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K"
  return String(n)
}

// ─── Channel Action Menu ─────────────────────────────────────────────────────
function ChannelMenu({
  channel,
  onEdit,
  onDelete,
  onView,
}: {
  channel: Channel
  onEdit: () => void
  onDelete: () => void
  onView: () => void
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener("mousedown", handleClick)
    return () => document.removeEventListener("mousedown", handleClick)
  }, [open])

  const items = [
    { icon: Eye, label: "View Channel", action: () => { onView(); setOpen(false) }, color: "text-foreground" },
    { icon: Edit, label: "Edit Channel", action: () => { onEdit(); setOpen(false) }, color: "text-foreground" },
    { icon: ExternalLink, label: "Open in App", action: () => { window.open(`/channel/${channel.id}`, "_blank"); setOpen(false) }, color: "text-foreground" },
    { icon: Trash2, label: "Delete Channel", action: () => { onDelete(); setOpen(false) }, color: "text-destructive" },
  ]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={e => { e.stopPropagation(); setOpen(v => !v) }}
        className="p-1 rounded-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            className="absolute right-0 top-full mt-1 w-44 bg-card border border-border/60 rounded-sm shadow-lg z-50 overflow-hidden"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.12 }}
          >
            {items.map(item => (
              <button
                key={item.label}
                onClick={item.action}
                className={`flex items-center gap-2 w-full px-2 py-1.5 text-xs hover:bg-accent transition-colors ${item.color}`}
              >
                <item.icon className="w-3.5 h-3.5 shrink-0" />
                {item.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── Create / Edit Modal ──────────────────────────────────────────────────────
function ChannelModal({
  channel,
  onClose,
  onSaved,
}: {
  channel: Channel | null
  onClose: () => void
  onSaved: () => void
}) {
  const supabase = createClient()
  const isEdit = !!channel

  const [name, setName] = useState(channel?.name ?? "")
  const [description, setDescription] = useState(channel?.description ?? "")
  const [avatarUrl, setAvatarUrl] = useState(channel?.avatar_url ?? "")
  const [bannerUrl, setBannerUrl] = useState(channel?.banner_url ?? "")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  async function handleSave() {
    if (!name.trim()) { setError("Channel name is required."); return }
    setSaving(true)
    setError("")

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError("Not authenticated."); setSaving(false); return }

    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      avatar_url: avatarUrl.trim() || null,
      banner_url: bannerUrl.trim() || null,
      user_id: user.id,
    }

    let err
    if (isEdit) {
      const res = await supabase.from("channels").update(payload).eq("id", channel!.id)
      err = res.error
    } else {
      const res = await supabase.from("channels").insert({ ...payload, subscribers: 0, total_views: 0, total_videos: 0, is_verified: false })
      err = res.error
    }

    if (err) { setError(err.message); setSaving(false) }
    else { onSaved(); onClose() }
  }

  const inputCls = "w-full h-8 px-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-2"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-md bg-card border border-border/50 rounded-sm shadow-2xl z-10"
        initial={{ scale: 0.95, y: 10 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.95, y: 10 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-2 border-b border-border/50">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <div className="w-6 h-6 rounded-sm bg-primary/10 flex items-center justify-center">
              <Tv className="w-3.5 h-3.5 text-primary" />
            </div>
            {isEdit ? "Edit Channel" : "Create Channel"}
          </h2>
          <button onClick={onClose} className="p-1 rounded-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-2 space-y-2">
          {error && (
            <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded-sm text-destructive text-xs">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {error}
            </div>
          )}

          <SettingsField label="Channel Name *">
            <input value={name} onChange={e => setName(e.target.value)} placeholder="My Awesome Channel" className={inputCls} maxLength={80} />
          </SettingsField>

          <SettingsField label="Description">
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What is this channel about?"
              rows={3}
              className="w-full px-3 py-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none transition-colors"
              maxLength={500}
            />
          </SettingsField>

          <SettingsField label="Avatar URL">
            <input value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} placeholder="https://example.com/avatar.jpg" className={inputCls} />
          </SettingsField>
          {avatarUrl && (
            <div className="flex items-center gap-2">
              <img src={avatarUrl} alt="Avatar preview" className="w-8 h-8 rounded-full object-cover border border-border/50" onError={e => (e.currentTarget.style.display = "none")} />
              <span className="text-[10px] text-muted-foreground">Avatar preview</span>
            </div>
          )}

          <SettingsField label="Banner URL">
            <input value={bannerUrl} onChange={e => setBannerUrl(e.target.value)} placeholder="https://example.com/banner.jpg" className={inputCls} />
          </SettingsField>
          {bannerUrl && (
            <div className="relative h-12 rounded-sm overflow-hidden border border-border/50">
              <img src={bannerUrl} alt="Banner preview" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = "none")} />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 p-2 border-t border-border/50">
          <GlowButton variant="outline" size="sm" className="flex-1" onClick={onClose} type="button">
            Cancel
          </GlowButton>
          <GlowButton size="sm" className="flex-1" onClick={handleSave} disabled={saving} type="button">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Channel"}
          </GlowButton>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Delete Confirm Modal ─────────────────────────────────────────────────────
function DeleteModal({ channel, onClose, onDeleted }: { channel: Channel; onClose: () => void; onDeleted: () => void }) {
  const supabase = createClient()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    setDeleting(true)
    await supabase.from("channels").delete().eq("id", channel.id)
    setDeleting(false)
    onDeleted()
    onClose()
  }

  return (
    <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className="relative w-full max-w-sm bg-card border border-border/50 rounded-sm shadow-2xl z-10 p-2 space-y-2"
        initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-sm bg-destructive/10 flex items-center justify-center">
            <Trash2 className="w-4 h-4 text-destructive" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">Delete Channel</p>
            <p className="text-xs text-muted-foreground">This will also delete all its videos.</p>
          </div>
        </div>
        <div className="p-2 bg-destructive/5 border border-destructive/20 rounded-sm">
          <p className="text-xs text-foreground font-medium truncate">{channel.name}</p>
          <p className="text-[10px] text-muted-foreground">{channel.total_videos} videos · {formatNum(channel.total_views)} views</p>
        </div>
        <div className="flex gap-2">
          <GlowButton variant="outline" size="sm" className="flex-1" onClick={onClose} type="button">Cancel</GlowButton>
          <GlowButton variant="destructive" size="sm" className="flex-1" onClick={handleDelete} disabled={deleting} type="button">
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            {deleting ? "Deleting..." : "Delete"}
          </GlowButton>
        </div>
      </motion.div>
    </motion.div>
  )
}

// ─── Tv icon (local fallback since not in lucide default set) ─────────────────
function Tv({ className }: { className?: string }) {
  return <Video className={className} />
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function ChannelSkeleton() {
  return (
    <div className="rounded-sm bg-card border border-border/50 overflow-hidden animate-pulse">
      <div className="h-20 bg-muted/30" />
      <div className="p-2 -mt-6 relative">
        <div className="flex items-end gap-2 mb-3">
          <div className="w-12 h-12 rounded-full bg-muted/40 border-2 border-card" />
          <div className="flex-1 space-y-1 pb-1">
            <div className="h-3 bg-muted/40 rounded w-2/3" />
            <div className="h-2.5 bg-muted/30 rounded w-1/3" />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-2">
          {[1, 2, 3].map(i => <div key={i} className="h-10 bg-muted/30 rounded-sm" />)}
        </div>
        <div className="h-2 bg-muted/30 rounded w-full mb-1" />
        <div className="h-2 bg-muted/30 rounded w-3/4 mb-3" />
        <div className="grid grid-cols-2 gap-2">
          <div className="h-7 bg-muted/30 rounded-sm" />
          <div className="h-7 bg-muted/30 rounded-sm" />
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ChannelsPage() {
  const supabase = createClient()
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [modalOpen, setModalOpen] = useState(false)
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null)
  const [deletingChannel, setDeletingChannel] = useState<Channel | null>(null)
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null)

  useEffect(() => { fetchChannels() }, [])

  async function fetchChannels() {
    setLoading(true)
    const { data } = await supabase.from("channels").select("*").order("created_at", { ascending: false })
    setChannels(data ?? [])
    setLoading(false)
  }

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 2800)
  }

  const filtered = channels.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (c.description ?? "").toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Summary stats
  const totalSubs = channels.reduce((s, c) => s + c.subscribers, 0)
  const totalViews = channels.reduce((s, c) => s + c.total_views, 0)
  const totalVideos = channels.reduce((s, c) => s + c.total_videos, 0)

  return (
    <div className="p-2 space-y-2">

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed top-14 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-2 rounded-sm shadow-lg text-xs font-medium border ${
              toast.type === "success"
                ? "bg-card border-green-500/30 text-green-400"
                : "bg-card border-destructive/30 text-destructive"
            }`}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {toast.type === "success" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <AnimatePresence>
        {modalOpen && (
          <ChannelModal
            channel={editingChannel}
            onClose={() => { setModalOpen(false); setEditingChannel(null) }}
            onSaved={() => { fetchChannels(); showToast(editingChannel ? "Channel updated!" : "Channel created!") }}
          />
        )}
        {deletingChannel && (
          <DeleteModal
            channel={deletingChannel}
            onClose={() => setDeletingChannel(null)}
            onDeleted={() => { fetchChannels(); showToast("Channel deleted.") }}
          />
        )}
      </AnimatePresence>

      {/* Stats Summary */}
      {!loading && channels.length > 0 && (
        <motion.div
          className="grid grid-cols-4 gap-2"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {[
            { label: "Channels", value: channels.length, icon: Tv },
            { label: "Subscribers", value: formatNum(totalSubs), icon: Users },
            { label: "Total Videos", value: totalVideos, icon: Video },
            { label: "Total Views", value: formatNum(totalViews), icon: TrendingUp },
          ].map(s => (
            <div key={s.label} className="p-2 bg-card border border-border/50 rounded-sm">
              <div className="flex items-center gap-1.5 mb-1">
                <s.icon className="w-3.5 h-3.5 text-primary" />
                <span className="text-[10px] text-muted-foreground">{s.label}</span>
              </div>
              <p className="text-sm font-bold text-foreground">{s.value}</p>
            </div>
          ))}
        </motion.div>
      )}

      {/* Search + Add */}
      <motion.div
        className="flex flex-col sm:flex-row gap-2"
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search channels..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <GlowButton
          size="sm"
          onClick={() => { setEditingChannel(null); setModalOpen(true) }}
          type="button"
        >
          <Plus className="w-4 h-4" />
          New Channel
        </GlowButton>
      </motion.div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {[1, 2, 3].map(i => <ChannelSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <motion.div
          className="flex flex-col items-center justify-center py-16 gap-3 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-14 h-14 rounded-sm bg-primary/10 flex items-center justify-center">
            <Users className="w-7 h-7 text-primary/60" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              {searchQuery ? "No channels match your search" : "No channels yet"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {searchQuery ? "Try a different keyword" : "Create your first channel to get started"}
            </p>
          </div>
          {!searchQuery && (
            <GlowButton size="sm" onClick={() => { setEditingChannel(null); setModalOpen(true) }} type="button">
              <Plus className="w-4 h-4" />
              Create Channel
            </GlowButton>
          )}
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
          {filtered.map((channel, index) => (
            <motion.div
              key={channel.id}
              className="rounded-sm bg-card border border-border/50 overflow-hidden hover:border-primary/30 transition-all group"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -1 }}
            >
              {/* Banner */}
              <div className="relative h-20 bg-gradient-to-br from-primary/20 to-primary/5">
                {channel.banner_url ? (
                  <img src={channel.banner_url} alt="Banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Video className="w-8 h-8 text-primary/20" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-card/80 to-transparent" />

                {/* Menu in corner */}
                <div className="absolute top-1 right-1">
                  <ChannelMenu
                    channel={channel}
                    onEdit={() => { setEditingChannel(channel); setModalOpen(true) }}
                    onDelete={() => setDeletingChannel(channel)}
                    onView={() => window.open(`/channel/${channel.id}`, "_blank")}
                  />
                </div>
              </div>

              {/* Content */}
              <div className="p-2 -mt-7 relative">
                <div className="flex items-end gap-2 mb-2">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-card bg-muted shrink-0">
                    {channel.avatar_url ? (
                      <img src={channel.avatar_url} alt={channel.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/10">
                        <span className="text-sm font-bold text-primary">{channel.name[0]?.toUpperCase()}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 pb-0.5">
                    <div className="flex items-center gap-1">
                      <h3 className="text-sm font-semibold text-foreground truncate">{channel.name}</h3>
                      {channel.is_verified && <BadgeCheck className="w-3.5 h-3.5 text-primary shrink-0" />}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(channel.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>

                {/* Stats row */}
                <div className="grid grid-cols-3 gap-1 mb-2">
                  {[
                    { icon: Users, label: "Subs", value: formatNum(channel.subscribers) },
                    { icon: Video, label: "Videos", value: channel.total_videos },
                    { icon: Eye, label: "Views", value: formatNum(channel.total_views) },
                  ].map(s => (
                    <div key={s.label} className="bg-background/60 rounded-sm p-1.5 text-center border border-border/30">
                      <s.icon className="w-3 h-3 text-primary mx-auto mb-0.5" />
                      <p className="text-xs font-semibold text-foreground leading-none">{s.value}</p>
                      <p className="text-[9px] text-muted-foreground mt-0.5">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Description */}
                {channel.description && (
                  <p className="text-[10px] text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
                    {channel.description}
                  </p>
                )}

                {/* Action buttons */}
                <div className="flex gap-1.5">
                  <GlowButton
                    variant="outline"
                    size="sm"
                    className="flex-1 text-[10px]"
                    onClick={() => { setEditingChannel(channel); setModalOpen(true) }}
                    type="button"
                  >
                    <Edit className="w-3 h-3" />
                    Edit
                  </GlowButton>
                  <GlowButton
                    variant="outline"
                    size="sm"
                    className="flex-1 text-[10px]"
                    onClick={() => window.open(`/channel/${channel.id}`, "_blank")}
                    type="button"
                  >
                    <ExternalLink className="w-3 h-3" />
                    Open
                  </GlowButton>
                  <GlowButton
                    variant="destructive"
                    size="sm"
                    className="px-2"
                    onClick={() => setDeletingChannel(channel)}
                    type="button"
                  >
                    <Trash2 className="w-3 h-3" />
                  </GlowButton>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Result count */}
      {!loading && filtered.length > 0 && searchQuery && (
        <p className="text-[10px] text-muted-foreground text-center pb-2">
          Showing {filtered.length} of {channels.length} channels
        </p>
      )}
    </div>
  )
}
