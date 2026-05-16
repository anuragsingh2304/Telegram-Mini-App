"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { SettingsCard, SettingsField } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  Link2,
  Plus,
  Copy,
  CheckCircle,
  XCircle,
  Trash2,
  ExternalLink,
  Eye,
  EyeOff,
  Bot,
  Smartphone,
  Loader2,
  AlertCircle,
  Pencil,
  X,
  MousePointerClick,
  Users,
  TrendingUp,
} from "lucide-react"

interface ShortenedLink {
  id: string
  short_code: string
  destination_url: string
  title: string
  description: string | null
  button_text: string
  bot_message: string
  bot_button_text: string
  clicks: number
  bot_clicks: number
  miniapp_clicks: number
  destination_clicks: number
  is_active: boolean
  created_at: string
}

interface BotConfig {
  bot_username: string
  mini_app_url: string
  web_app_url: string
  webhook_url: string
}

interface FormState {
  destination_url: string
  title: string
  description: string
  button_text: string
  bot_message: string
  bot_button_text: string
}

const DEFAULT_FORM: FormState = {
  destination_url: "",
  title: "Click to Continue",
  description: "",
  button_text: "Continue",
  bot_message: "Click the button below to continue",
  bot_button_text: "Continue",
}

const generateShortCode = () => {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let code = ""
  for (let i = 0; i < 8; i++) code += chars.charAt(Math.floor(Math.random() * chars.length))
  return code
}

export default function LinkShortenerPage() {
  const [links, setLinks]         = useState<ShortenedLink[]>([])
  const [botConfig, setBotConfig] = useState<BotConfig | null>(null)
  const [loading, setLoading]     = useState(true)
  const [saving, setSaving]       = useState(false)
  const [showForm, setShowForm]   = useState(false)
  const [editId, setEditId]       = useState<string | null>(null)
  const [copied, setCopied]       = useState<string | null>(null)
  const [toast, setToast]         = useState<{ type: "success" | "error"; msg: string } | null>(null)
  const [form, setForm]           = useState<FormState>(DEFAULT_FORM)

  const supabase = createClient()

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const copyToClipboard = (text: string, key: string) => {
    if (!text || text.startsWith("—")) return
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  // Fetch bot config for URL generation
  const fetchBotConfig = useCallback(async () => {
    const { data } = await supabase
      .from("bot_settings")
      .select("bot_username, mini_app_url, web_app_url, webhook_url")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (data) {
      // Derive bot_username from mini_app_url if not stored
      let username = data.bot_username || ""
      if (!username && data.mini_app_url) {
        const m = data.mini_app_url.match(/t\.me\/([^/?]+)/)
        if (m) username = m[1]
      }
      setBotConfig({ ...data, bot_username: username })
    }
  }, [supabase])

  const fetchLinks = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from("shortened_links")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (!error && data) setLinks(data)
    setLoading(false)
  }, [supabase])

  useEffect(() => {
    fetchLinks()
    fetchBotConfig()
  }, [fetchLinks, fetchBotConfig])

  // ── URL helpers ────────────────────────────────────────────────────────────
  const getMiniAppUrl = (short_code: string) => {
    if (!botConfig?.mini_app_url) return "— configure mini app URL in bot settings —"
    const tmeBase = botConfig.mini_app_url.replace(/\/$/, "")
    return `${tmeBase}?startapp=go_${short_code}`
  }

  const getBotUrl = (short_code: string) => {
    if (!botConfig?.bot_username) return "— configure bot settings first —"
    return `https://t.me/${botConfig.bot_username}?start=link_${short_code}`
  }

  const getDirectUrl = (short_code: string) => {
    let origin = ""
    if (botConfig?.web_app_url) {
      try { origin = new URL(botConfig.web_app_url).origin } catch {}
    }
    if (!origin && botConfig?.webhook_url) {
      try { origin = new URL(botConfig.webhook_url).origin } catch {}
    }
    if (!origin && typeof window !== "undefined") origin = window.location.origin
    return `${origin}/go/${short_code}`
  }

  // ── Create ─────────────────────────────────────────────────────────────────
  const handleCreate = async () => {
    if (!form.destination_url.trim()) { showToast("error", "Destination URL is required"); return }
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const { data, error } = await supabase
      .from("shortened_links")
      .insert({
        user_id: user.id,
        short_code: generateShortCode(),
        destination_url: form.destination_url.trim(),
        title: form.title,
        description: form.description || null,
        button_text: form.button_text,
        bot_message: form.bot_message,
        bot_button_text: form.bot_button_text,
      })
      .select()
      .single()

    if (error || !data) {
      showToast("error", "Failed to create link")
    } else {
      setLinks([data, ...links])
      setForm(DEFAULT_FORM)
      setShowForm(false)
      showToast("success", "Link created successfully")
    }
    setSaving(false)
  }

  // ── Edit ───────────────────────────────────────────────────────────────────
  const startEdit = (link: ShortenedLink) => {
    setEditId(link.id)
    setForm({
      destination_url: link.destination_url,
      title: link.title,
      description: link.description ?? "",
      button_text: link.button_text,
      bot_message: link.bot_message,
      bot_button_text: link.bot_button_text,
    })
    setShowForm(true)
  }

  const cancelForm = () => {
    setShowForm(false)
    setEditId(null)
    setForm(DEFAULT_FORM)
  }

  const handleSave = async () => {
    if (!form.destination_url.trim()) { showToast("error", "Destination URL is required"); return }
    setSaving(true)

    if (editId) {
      // Update existing
      const { data, error } = await supabase
        .from("shortened_links")
        .update({
          destination_url: form.destination_url.trim(),
          title: form.title,
          description: form.description || null,
          button_text: form.button_text,
          bot_message: form.bot_message,
          bot_button_text: form.bot_button_text,
        })
        .eq("id", editId)
        .select()
        .single()

      if (error || !data) {
        showToast("error", "Failed to update link")
      } else {
        setLinks(links.map(l => l.id === editId ? data : l))
        cancelForm()
        showToast("success", "Link updated successfully")
      }
    } else {
      await handleCreate()
      return
    }
    setSaving(false)
  }

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("shortened_links").delete().eq("id", id)
    if (!error) {
      setLinks(links.filter(l => l.id !== id))
      showToast("success", "Link deleted")
    }
  }

  // ── Toggle active ──────────────────────────────────────────────────────────
  const handleToggleActive = async (id: string, is_active: boolean) => {
    const { error } = await supabase
      .from("shortened_links")
      .update({ is_active: !is_active })
      .eq("id", id)
    if (!error) setLinks(links.map(l => l.id === id ? { ...l, is_active: !is_active } : l))
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-2 space-y-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-28 bg-card border border-border/50 rounded-sm animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="p-2 space-y-3">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`p-2 rounded-sm border flex items-center gap-2 text-xs ${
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

      {/* Header */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
            <Link2 className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-foreground">Link Shortener</h1>
            <p className="text-[10px] text-muted-foreground">{links.length} link{links.length !== 1 ? "s" : ""} created</p>
          </div>
        </div>
        <GlowButton onClick={() => { cancelForm(); setShowForm(true) }} size="sm">
          <Plus className="w-3.5 h-3.5" />
          New Link
        </GlowButton>
      </motion.div>

      {/* Create / Edit Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{ overflow: "hidden" }}
          >
            <SettingsCard
              title={editId ? "Edit Link" : "Create New Link"}
              icon={editId ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            >
              <div className="space-y-3">
                {/* Destination URL */}
                <SettingsField label="Destination URL *">
                  <input
                    type="url"
                    value={form.destination_url}
                    onChange={(e) => setForm({ ...form, destination_url: e.target.value })}
                    placeholder="https://t.me/yourchannel"
                    className="w-full h-8 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                  />
                </SettingsField>

                {/* Landing page content */}
                <div className="p-2 rounded-sm bg-muted/20 border border-border/30 space-y-2">
                  <p className="text-[10px] text-primary font-semibold uppercase tracking-wide">
                    Landing Page (shown after ads)
                  </p>
                  <SettingsField label="Title">
                    <input
                      type="text"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="Click to Continue"
                      className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                    />
                  </SettingsField>
                  <SettingsField label="Description (optional)">
                    <textarea
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      placeholder="Optional description..."
                      rows={2}
                      className="w-full px-2 py-1.5 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none"
                    />
                  </SettingsField>
                  <SettingsField label="Button Text">
                    <input
                      type="text"
                      value={form.button_text}
                      onChange={(e) => setForm({ ...form, button_text: e.target.value })}
                      placeholder="Continue"
                      className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                    />
                  </SettingsField>
                </div>

                {/* Bot message config */}
                <div className="p-2 rounded-sm bg-primary/5 border border-primary/20 space-y-2">
                  <p className="text-[10px] text-primary font-semibold uppercase tracking-wide">
                    Bot Message Configuration
                  </p>
                  <SettingsField label="Bot Reply Message">
                    <textarea
                      value={form.bot_message}
                      onChange={(e) => setForm({ ...form, bot_message: e.target.value })}
                      placeholder="Click the button below to continue"
                      rows={2}
                      className="w-full px-2 py-1.5 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none"
                    />
                  </SettingsField>
                  <SettingsField label="Inline Button Text">
                    <input
                      type="text"
                      value={form.bot_button_text}
                      onChange={(e) => setForm({ ...form, bot_button_text: e.target.value })}
                      placeholder="Continue"
                      className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                    />
                  </SettingsField>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    onClick={cancelForm}
                    className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    <X className="w-3 h-3" />Cancel
                  </button>
                  <GlowButton onClick={handleSave} disabled={saving} size="sm">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : (editId ? <Pencil className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />)}
                    {saving ? "Saving..." : editId ? "Save Changes" : "Create Link"}
                  </GlowButton>
                </div>
              </div>
            </SettingsCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* How it works */}
      <motion.div
        className="p-2 rounded-sm bg-primary/10 border border-primary/30 flex items-start gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <div className="text-[10px] text-muted-foreground space-y-0.5">
          <p className="font-medium text-foreground">How it works</p>
          <p>1. User opens Mini App URL or Bot URL</p>
          <p>2. Ads are shown (Monetag / AdsGram)</p>
          <p>3. Landing page appears with your button</p>
          <p>4. User taps button — destination URL opens</p>
        </div>
      </motion.div>

      {/* Links list */}
      {links.length === 0 ? (
        <motion.div
          className="py-10 text-center border border-dashed border-border/50 rounded-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Link2 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">No links yet</p>
          <p className="text-[10px] text-muted-foreground mt-1">Click &quot;New Link&quot; to get started</p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          {links.map((link, index) => (
            <motion.div
              key={link.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              className="p-3 bg-card border border-border/50 rounded-sm space-y-3"
            >
              {/* Link header */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${link.is_active ? "bg-green-500" : "bg-muted-foreground"}`} />
                    <span className="text-xs font-semibold text-foreground truncate">{link.title}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">{link.destination_url}</p>
                </div>
                <div className="flex items-center gap-0.5 flex-shrink-0">
                  {/* Edit */}
                  <button
                    onClick={() => startEdit(link)}
                    className="p-1.5 rounded-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  {/* Toggle active */}
                  <button
                    onClick={() => handleToggleActive(link.id, link.is_active)}
                    className={`p-1.5 rounded-sm transition-colors ${link.is_active ? "text-green-500 hover:bg-green-500/10" : "text-muted-foreground hover:bg-accent"}`}
                    title={link.is_active ? "Deactivate" : "Activate"}
                  >
                    {link.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  {/* Delete */}
                  <button
                    onClick={() => handleDelete(link.id)}
                    className="p-1.5 rounded-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* URLs */}
              <div className="space-y-1.5">
                {/* Mini App URL */}
                <div className="flex items-center gap-2 p-1.5 bg-muted/30 rounded-sm">
                  <Smartphone className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">Mini App:</span>
                  <span className="text-[10px] text-foreground truncate flex-1 font-mono">
                    {getMiniAppUrl(link.short_code)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(getMiniAppUrl(link.short_code), `app-${link.id}`)}
                    className="p-1 hover:bg-accent rounded-sm transition-colors flex-shrink-0"
                  >
                    {copied === `app-${link.id}`
                      ? <CheckCircle className="w-3 h-3 text-green-500" />
                      : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </button>
                </div>

                {/* Bot URL */}
                <div className="flex items-center gap-2 p-1.5 bg-muted/30 rounded-sm">
                  <Bot className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">Bot URL:</span>
                  <span className="text-[10px] text-foreground truncate flex-1 font-mono">
                    {getBotUrl(link.short_code)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(getBotUrl(link.short_code), `bot-${link.id}`)}
                    className="p-1 hover:bg-accent rounded-sm transition-colors flex-shrink-0"
                  >
                    {copied === `bot-${link.id}`
                      ? <CheckCircle className="w-3 h-3 text-green-500" />
                      : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </button>
                </div>

                {/* Direct URL */}
                <div className="flex items-center gap-2 p-1.5 bg-muted/30 rounded-sm">
                  <ExternalLink className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">Direct:</span>
                  <span className="text-[10px] text-foreground truncate flex-1 font-mono">
                    {getDirectUrl(link.short_code)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(getDirectUrl(link.short_code), `direct-${link.id}`)}
                    className="p-1 hover:bg-accent rounded-sm transition-colors flex-shrink-0"
                  >
                    {copied === `direct-${link.id}`
                      ? <CheckCircle className="w-3 h-3 text-green-500" />
                      : <Copy className="w-3 h-3 text-muted-foreground" />}
                  </button>
                </div>
              </div>

              {/* Stats — Views vs Destination Clicks */}
              <div className="pt-1 border-t border-border/30 space-y-2">
                {/* Row 1 — Views breakdown */}
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="p-1.5 bg-muted/20 rounded-sm text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Users className="w-3 h-3 text-blue-400" />
                      <span className="text-[9px] text-muted-foreground uppercase tracking-wide">Total Views</span>
                    </div>
                    <p className="text-xs font-bold text-foreground">{(link.clicks ?? 0).toLocaleString()}</p>
                  </div>
                  <div className="p-1.5 bg-muted/20 rounded-sm text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Bot className="w-3 h-3 text-violet-400" />
                      <span className="text-[9px] text-muted-foreground uppercase tracking-wide">Bot</span>
                    </div>
                    <p className="text-xs font-bold text-foreground">{(link.bot_clicks ?? 0).toLocaleString()}</p>
                  </div>
                  <div className="p-1.5 bg-muted/20 rounded-sm text-center">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Smartphone className="w-3 h-3 text-cyan-400" />
                      <span className="text-[9px] text-muted-foreground uppercase tracking-wide">App</span>
                    </div>
                    <p className="text-xs font-bold text-foreground">{(link.miniapp_clicks ?? 0).toLocaleString()}</p>
                  </div>
                </div>

                {/* Row 2 — Destination clicks + conversion */}
                <div className="flex items-center gap-2 p-2 bg-green-500/5 border border-green-500/20 rounded-sm">
                  <MousePointerClick className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
                  <div className="flex-1">
                    <span className="text-[10px] text-muted-foreground">Reached Destination</span>
                    <span className="ml-2 text-xs font-bold text-green-400">
                      {(link.destination_clicks ?? 0).toLocaleString()}
                    </span>
                  </div>
                  {(link.clicks ?? 0) > 0 && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <TrendingUp className="w-3 h-3 text-green-400" />
                      <span className="text-[10px] font-semibold text-green-400">
                        {Math.round(((link.destination_clicks ?? 0) / (link.clicks ?? 1)) * 100)}% CTR
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
