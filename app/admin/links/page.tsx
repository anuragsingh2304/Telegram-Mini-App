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
  Bot,
  Smartphone,
  Loader2,
  AlertCircle,
  BarChart3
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
  is_active: boolean
  created_at: string
}

const generateShortCode = () => {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

export default function LinkShortenerPage() {
  const [links, setLinks] = useState<ShortenedLink[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null)
  
  // Form state
  const [form, setForm] = useState({
    destination_url: "",
    title: "Click to Continue",
    description: "",
    button_text: "Continue",
    bot_message: "Click the button below to watch the video",
    bot_button_text: "Watch Video"
  })

  const supabase = createClient()

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchLinks = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from("shortened_links")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })

    if (!error && data) {
      setLinks(data)
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchLinks() }, [fetchLinks])

  const handleCreate = async () => {
    if (!form.destination_url) {
      showToast("error", "Please enter a destination URL")
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const short_code = generateShortCode()

    const { data, error } = await supabase
      .from("shortened_links")
      .insert({
        user_id: user.id,
        short_code,
        destination_url: form.destination_url,
        title: form.title,
        description: form.description || null,
        button_text: form.button_text,
        bot_message: form.bot_message,
        bot_button_text: form.bot_button_text
      })
      .select()
      .single()

    if (error) {
      showToast("error", "Failed to create link")
    } else if (data) {
      setLinks([data, ...links])
      setForm({
        destination_url: "",
        title: "Click to Continue",
        description: "",
        button_text: "Continue",
        bot_message: "Click the button below to watch the video",
        bot_button_text: "Watch Video"
      })
      setShowForm(false)
      showToast("success", "Link created successfully")
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase
      .from("shortened_links")
      .delete()
      .eq("id", id)

    if (!error) {
      setLinks(links.filter(l => l.id !== id))
      showToast("success", "Link deleted")
    }
  }

  const handleToggleActive = async (id: string, is_active: boolean) => {
    const { error } = await supabase
      .from("shortened_links")
      .update({ is_active: !is_active })
      .eq("id", id)

    if (!error) {
      setLinks(links.map(l => l.id === id ? { ...l, is_active: !is_active } : l))
    }
  }

  // Extract mini app short name from mini_app_url (e.g. https://t.me/BOT/AppName -> AppName)
  const getMiniAppShortName = () => {
    if (!botConfig?.mini_app_url) return ""
    const match = botConfig.mini_app_url.match(/t\.me\/[^/]+\/([^?/]+)/)
    return match ? match[1] : ""
  }

  // Get clean origin from web_app_url or current window
  const getAppOrigin = () => {
    if (botConfig?.web_app_url) {
      try { return new URL(botConfig.web_app_url).origin } catch {}
    }
    return typeof window !== "undefined" ? window.location.origin : ""
  }

  // Bot deep link: opens bot chat, bot sends custom message with web_app button
  const getBotUrl = (short_code: string) => {
    if (!botConfig?.bot_username) return "— configure bot settings first —"
    return `https://t.me/${botConfig.bot_username}?start=link_${short_code}`
  }

  // Mini app direct URL: opens mini app with go_ prefix so root page routes correctly
  const getMiniAppUrl = (short_code: string) => {
    const shortName = getMiniAppShortName()
    if (!botConfig?.bot_username || !shortName) return "— configure mini app URL in bot settings —"
    return `https://t.me/${botConfig.bot_username}/${shortName}?startapp=go_${short_code}`
  }

  // Direct web URL: works in browser without Telegram
  const getDirectUrl = (short_code: string) => {
    const origin = getAppOrigin()
    if (!origin) return "— configure web app URL in bot settings —"
    return `${origin}/go/${short_code}`
  }

  const getBotUrl = (short_code: string) =>
    `https://t.me/${BOT_USERNAME}?start=link_${short_code}`

  // Mini app URL uses go_ prefix so /watch page knows to redirect to /go/[code]
  const getMiniAppUrl = (short_code: string) =>
    `https://t.me/${BOT_USERNAME}/${MINI_APP_SHORT_NAME}?startapp=go_${short_code}`

  const getDirectUrl = (short_code: string) =>
    `${APP_URL}/go/${short_code}`

  if (loading) {
    return (
      <div className="p-2 space-y-3">
        <div className="h-32 bg-card border border-border/50 rounded-sm animate-pulse" />
        <div className="h-48 bg-card border border-border/50 rounded-sm animate-pulse" />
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
            <p className="text-[10px] text-muted-foreground">Create monetized links with ads</p>
          </div>
        </div>
        <GlowButton onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="w-3.5 h-3.5" />
          Create Link
        </GlowButton>
      </motion.div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <SettingsCard title="Create New Link" icon={<Plus className="w-4 h-4" />}>
              <div className="space-y-3">
                <SettingsField label="Destination URL *">
                  <input
                    type="url"
                    value={form.destination_url}
                    onChange={(e) => setForm({ ...form, destination_url: e.target.value })}
                    placeholder="https://example.com/your-page"
                    className="w-full h-8 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                  />
                </SettingsField>

                <div className="p-2 rounded-sm bg-muted/20 border border-border/30">
                  <p className="text-[10px] text-primary font-semibold uppercase tracking-wide mb-2">
                    Landing Page Content (after ads)
                  </p>
                  <div className="space-y-2">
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
                        placeholder="Optional description text..."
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
                </div>

                <div className="p-2 rounded-sm bg-primary/5 border border-primary/20">
                  <p className="text-[10px] text-primary font-semibold uppercase tracking-wide mb-2">
                    Bot Message Configuration
                  </p>
                  <div className="space-y-2">
                    <SettingsField label="Bot Reply Message">
                      <textarea
                        value={form.bot_message}
                        onChange={(e) => setForm({ ...form, bot_message: e.target.value })}
                        placeholder="Click the button below to watch the video"
                        rows={2}
                        className="w-full px-2 py-1.5 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none"
                      />
                    </SettingsField>
                    <SettingsField label="Inline Button Text">
                      <input
                        type="text"
                        value={form.bot_button_text}
                        onChange={(e) => setForm({ ...form, bot_button_text: e.target.value })}
                        placeholder="Watch Video"
                        className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
                      />
                    </SettingsField>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setShowForm(false)}
                    className="px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <GlowButton onClick={handleCreate} disabled={saving} size="sm">
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                    {saving ? "Creating..." : "Create Link"}
                  </GlowButton>
                </div>
              </div>
            </SettingsCard>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Info */}
      <motion.div
        className="p-2 rounded-sm bg-primary/10 border border-primary/30 flex items-start gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <div className="text-[10px] text-muted-foreground">
          <p className="font-medium text-foreground mb-0.5">How it works:</p>
          <p>1. User clicks Bot URL or Mini App URL</p>
          <p>2. Ads are shown first (Monetag/AdsGram)</p>
          <p>3. Landing page appears with your custom message</p>
          <p>4. User clicks button to go to destination</p>
        </div>
      </motion.div>

      {/* Links List */}
      {links.length === 0 ? (
        <motion.div
          className="p-6 text-center border border-dashed border-border/50 rounded-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Link2 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">No links created yet</p>
          <p className="text-[10px] text-muted-foreground mt-1">Click &quot;Create Link&quot; to get started</p>
        </motion.div>
      ) : (
        <div className="space-y-2">
          {links.map((link, index) => (
            <motion.div
              key={link.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-3 bg-card border border-border/50 rounded-sm space-y-3"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${link.is_active ? "bg-green-500" : "bg-muted-foreground"}`} />
                    <span className="text-xs font-medium text-foreground truncate">{link.title}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                    {link.destination_url}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleToggleActive(link.id, link.is_active)}
                    className={`p-1 rounded-sm transition-colors ${link.is_active ? "text-green-500 hover:bg-green-500/10" : "text-muted-foreground hover:bg-accent"}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(link.id)}
                    className="p-1 rounded-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* URLs */}
              <div className="space-y-1.5">
                {/* Bot URL */}
                <div className="flex items-center gap-2 p-1.5 bg-muted/30 rounded-sm">
                  <Bot className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">Bot URL:</span>
                  <span className="text-[10px] text-foreground truncate flex-1 font-mono">
                    {getBotUrl(link.short_code)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(getBotUrl(link.short_code), `bot-${link.id}`)}
                    className="p-1 hover:bg-accent rounded-sm transition-colors"
                  >
                    {copied === `bot-${link.id}` ? (
                      <CheckCircle className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    )}
                  </button>
                </div>

                {/* Mini App URL */}
                <div className="flex items-center gap-2 p-1.5 bg-muted/30 rounded-sm">
                  <Smartphone className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">Mini App:</span>
                  <span className="text-[10px] text-foreground truncate flex-1 font-mono">
                    {getMiniAppUrl(link.short_code)}
                  </span>
                  <button
                    onClick={() => copyToClipboard(getMiniAppUrl(link.short_code), `app-${link.id}`)}
                    className="p-1 hover:bg-accent rounded-sm transition-colors"
                  >
                    {copied === `app-${link.id}` ? (
                      <CheckCircle className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    )}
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
                    className="p-1 hover:bg-accent rounded-sm transition-colors"
                  >
                    {copied === `direct-${link.id}` ? (
                      <CheckCircle className="w-3 h-3 text-green-500" />
                    ) : (
                      <Copy className="w-3 h-3 text-muted-foreground" />
                    )}
                  </button>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-4 pt-1 border-t border-border/30">
                <div className="flex items-center gap-1">
                  <BarChart3 className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">Total: {link.clicks}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Bot className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">Bot: {link.bot_clicks}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Smartphone className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">App: {link.miniapp_clicks}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
