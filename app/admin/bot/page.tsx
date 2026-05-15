"use client"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { SettingsCard, SettingsField } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  Bot,
  Key,
  Link as LinkIcon,
  Globe,
  CheckCircle,
  XCircle,
  RefreshCw,
  Copy,
  ExternalLink,
  Zap,
  Save,
  Loader2
} from "lucide-react"

interface BotSettings {
  id?: string
  bot_token: string
  bot_username: string
  webhook_url: string
  mini_app_url: string
  web_app_url: string   // actual Vercel domain URL for web_app buttons
  is_connected: boolean
}

const defaults: BotSettings = {
  bot_token: "",
  bot_username: "",
  webhook_url: "",
  mini_app_url: "",
  web_app_url: "",
  is_connected: false,
}

export default function BotSettingsPage() {
  const [settings, setSettings] = useState<BotSettings>(defaults)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null)
  const [telegramUserCount, setTelegramUserCount] = useState(0)
  const [webhookInfo, setWebhookInfo] = useState<Record<string, any> | null>(null)
  const supabase = createClient()

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from("bot_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()

    const correctWebhookPath = "/api/telegram/webhook"
    if (!error && data) {
      // Always enforce correct webhook path — fix any old wrong URLs
      const needsFix = !data.webhook_url || !data.webhook_url.endsWith(correctWebhookPath)
      const correctedUrl = typeof window !== "undefined"
        ? `${window.location.origin}${correctWebhookPath}`
        : data.webhook_url
      // Auto-fill web_app_url from current origin if not set
      const autoWebAppUrl = (!data.web_app_url && typeof window !== "undefined")
        ? `${window.location.origin}/watch`
        : (data.web_app_url ?? "")
      setSettings({ ...data, webhook_url: correctedUrl, web_app_url: autoWebAppUrl })

      // Silently fix wrong URL in DB
      if (needsFix && data.id) {
        supabase
          .from("bot_settings")
          .update({ webhook_url: correctedUrl })
          .eq("id", data.id)
          .then(({ error: e }) => {
            if (e) console.error("[v0] Could not auto-fix webhook URL:", e.message)
          })
      }
    } else {
      // No saved settings yet — prefill correct webhook URL
      if (typeof window !== "undefined") {
        setSettings(s => ({
          ...s,
          webhook_url: `${window.location.origin}${correctWebhookPath}`,
        }))
      }
    }
    setLoading(false)
  }, [supabase])

  const fetchTelegramUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/telegram/users")
      if (res.ok) {
        const json = await res.json()
        setTelegramUserCount(json.count ?? 0)
      }
    } catch (err) {
      console.error("[v0] Error fetching telegram users:", err)
    }
  }, [])

  useEffect(() => { 
    fetchSettings()
    fetchTelegramUsers()
  }, [fetchSettings])

  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const payload = {
      bot_token:    settings.bot_token.trim(),
      bot_username: settings.bot_username.trim(),
      webhook_url:  settings.webhook_url.trim(),
      mini_app_url: settings.mini_app_url.trim(),
      web_app_url:  settings.web_app_url.trim(),
      is_connected: settings.is_connected,
      user_id:      user.id,
    }

    let error
    if (settings.id) {
      ({ error } = await supabase.from("bot_settings").update(payload).eq("id", settings.id))
    } else {
      const { data, error: err } = await supabase.from("bot_settings").insert(payload).select().single()
      error = err
      if (data) setSettings((s) => ({ ...s, id: data.id }))
    }

    setSaving(false)
    if (error) showToast("error", "Failed to save settings.")
    else showToast("success", "Bot settings saved.")
  }

  const handleVerify = async () => {
    if (!settings.bot_token.trim()) {
      showToast("error", "Enter a bot token first.")
      return
    }
    setVerifying(true)
    try {
      // Call Telegram getMe to validate the token
      const res = await fetch(`https://api.telegram.org/bot${settings.bot_token.trim()}/getMe`)
      const json = await res.json()
      if (json.ok) {
        const username = json.result?.username ?? settings.bot_username
        setSettings(s => ({ ...s, is_connected: true, bot_username: username }))
        showToast("success", `Bot @${username} verified successfully.`)
      } else {
        setSettings(s => ({ ...s, is_connected: false }))
        showToast("error", `Telegram error: ${json.description ?? "Invalid token"}`)
      }
    } catch {
      setSettings(s => ({ ...s, is_connected: false }))
      showToast("error", "Network error. Check your connection.")
    }
    setVerifying(false)
  }

  const handleSetWebhook = async () => {
    if (!settings.bot_token.trim()) {
      showToast("error", "Enter bot token first.")
      return
    }
    setVerifying(true)
    try {
      // Always force the correct webhook path regardless of what is saved
      const correctWebhookUrl = `${window.location.origin}/api/telegram/webhook`

      const res = await fetch(
        `https://api.telegram.org/bot${settings.bot_token.trim()}/setWebhook`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url: correctWebhookUrl,
            allowed_updates: ["message", "callback_query", "inline_query"],
            drop_pending_updates: true,
          }),
        },
      )
      const json = await res.json()

      if (json.ok) {
        // Update local state
        setSettings(s => ({ ...s, webhook_url: correctWebhookUrl }))

        // Persist correct URL to DB immediately
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          if (settings.id) {
            await supabase
              .from("bot_settings")
              .update({ webhook_url: correctWebhookUrl })
              .eq("id", settings.id)
          } else {
            await supabase.from("bot_settings").upsert({
              user_id: user.id,
              bot_token: settings.bot_token,
              webhook_url: correctWebhookUrl,
            }, { onConflict: "user_id" })
          }
        }

        showToast("success", `Webhook set: ${correctWebhookUrl}`)
      } else {
        showToast("error", `Telegram error: ${json.description ?? "Unknown error"}`)
      }
    } catch (err) {
      console.error("[v0] handleSetWebhook error:", err)
      showToast("error", "Network error setting webhook.")
    }
    setVerifying(false)
  }

  const handleDeleteWebhook = async () => {
    if (!settings.bot_token.trim()) {
      showToast("error", "Enter bot token first.")
      return
    }
    setVerifying(true)
    try {
      const res = await fetch(`https://api.telegram.org/bot${settings.bot_token.trim()}/deleteWebhook`)
      const json = await res.json()
      if (json.ok) {
        showToast("success", "Webhook removed.")
      } else {
        showToast("error", `Error: ${json.description ?? "Unknown"}`)
      }
    } catch {
      showToast("error", "Network error.")
    }
    setVerifying(false)
  }

  const handleCheckWebhook = async () => {
    if (!settings.bot_token.trim()) {
      showToast("error", "Enter bot token first.")
      return
    }
    setVerifying(true)
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${settings.bot_token.trim()}/getWebhookInfo`,
      )
      const json = await res.json()
      setWebhookInfo(json)
      if (json.ok && json.result?.url) {
        const isCorrect = json.result.url.endsWith("/api/telegram/webhook")
        showToast(isCorrect ? "success" : "error",
          isCorrect
            ? "Webhook is correctly set."
            : `Wrong URL on Telegram: ${json.result.url} — click Set Webhook to fix.`,
        )
      } else {
        showToast("error", "No webhook registered on Telegram — click Set Webhook.")
      }
    } catch {
      showToast("error", "Network error checking webhook.")
    }
    setVerifying(false)
  }

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2000)
  }

  if (loading) {
    return (
      <div className="p-2 max-w-2xl mx-auto space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 bg-card border border-border/50 rounded-sm animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="p-2 space-y-3 max-w-2xl mx-auto">
      {/* Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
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

      {/* Connection Status */}
      <motion.div
        className={`p-3 rounded-sm border flex items-center gap-3 ${
          settings.is_connected
            ? "bg-green-500/10 border-green-500/30"
            : "bg-destructive/10 border-destructive/30"
        }`}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className={`w-10 h-10 rounded-sm flex items-center justify-center flex-shrink-0 ${
          settings.is_connected ? "bg-green-500/20" : "bg-destructive/20"
        }`}>
          {settings.is_connected
            ? <CheckCircle className="w-5 h-5 text-green-500" />
            : <XCircle className="w-5 h-5 text-destructive" />
          }
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">
            {settings.is_connected ? "Bot Connected" : "Bot Not Connected"}
          </p>
          <p className="text-xs text-muted-foreground">
            {settings.is_connected
              ? `@${settings.bot_username || "your_bot"} is live`
              : "Configure your bot settings below to connect"}
          </p>
        </div>
        <GlowButton variant="outline" size="sm" onClick={handleVerify} disabled={verifying}>
          {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Verify
        </GlowButton>
      </motion.div>

      {/* Bot Credentials */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <SettingsCard
          title="Bot Credentials"
          description="Configure your Telegram bot credentials"
          icon={<Key className="w-4 h-4 text-primary" />}
        >
          <SettingsField label="Bot Token">
            <div className="relative">
              <input
                type="password"
                value={settings.bot_token}
                onChange={(e) => setSettings({ ...settings, bot_token: e.target.value })}
                placeholder="Enter your bot token from @BotFather"
                className="w-full h-8 pl-3 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground font-mono"
              />
              <button
                onClick={() => copy(settings.bot_token, "token")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <Copy className={`w-3.5 h-3.5 ${copied === "token" ? "text-green-500" : "text-muted-foreground"}`} />
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              Get this from <span className="text-primary">@BotFather</span> on Telegram
            </p>
          </SettingsField>

          <SettingsField label="Bot Username">
            <div className="relative">
              <Bot className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={settings.bot_username}
                onChange={(e) => setSettings({ ...settings, bot_username: e.target.value })}
                placeholder="@YourBotUsername"
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </SettingsField>

          <div className="p-2 bg-primary/5 border border-primary/20 rounded-sm">
            <p className="text-[10px] text-primary font-medium">Welcome Message</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Configure the welcome message in <span className="text-primary font-medium">Settings page</span>. It is automatically sent when users start the bot.
            </p>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Webhook Configuration */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <SettingsCard
          title="Webhook Configuration"
          description="Set up webhook URL for receiving updates"
          icon={<Globe className="w-4 h-4 text-primary" />}
        >
          <SettingsField label="Webhook URL">
            <div className="relative">
              <LinkIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={settings.webhook_url}
                onChange={(e) => setSettings({ ...settings, webhook_url: e.target.value })}
                placeholder="https://your-domain.com/api/webhook"
                className="w-full h-8 pl-8 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
              <button
                onClick={() => copy(settings.webhook_url, "webhook")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <Copy className={`w-3.5 h-3.5 ${copied === "webhook" ? "text-green-500" : "text-muted-foreground"}`} />
              </button>
            </div>
          </SettingsField>

          <SettingsField label="Mini App URL (t.me link)">
            <div className="relative">
              <Zap className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={settings.mini_app_url}
                onChange={(e) => setSettings({ ...settings, mini_app_url: e.target.value })}
                placeholder="https://t.me/YourBot/watch"
                className="w-full h-8 pl-8 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
              {settings.mini_app_url && (
                <a
                  href={settings.mini_app_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                </a>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              Example: <span className="text-primary font-mono">https://t.me/YourBot/watch</span>
            </p>
          </SettingsField>

          <SettingsField label="Web App URL (Vercel domain)">
            <div className="relative">
              <Globe className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={settings.web_app_url}
                onChange={(e) => setSettings({ ...settings, web_app_url: e.target.value })}
                placeholder="https://yourapp.vercel.app/watch"
                className="w-full h-8 pl-8 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
              {settings.web_app_url && (
                <a
                  href={settings.web_app_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                </a>
              )}
            </div>
            <div className="mt-1 p-2 bg-amber-500/5 border border-amber-500/20 rounded-sm">
              <p className="text-[10px] text-amber-400 font-medium">Required for Watch button to work</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                This must be your actual Vercel deployment URL ending in <span className="text-primary font-mono">/watch</span>.
                Telegram uses this to inject the video session ID into the mini app.
                Example: <span className="text-primary font-mono">https://yourapp.vercel.app/watch</span>
              </p>
            </div>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      {/* Bot Stats */}
      <motion.div
        className="grid grid-cols-2 gap-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
      >
        <div className="p-2 bg-card border border-border/50 rounded-sm">
          <p className="text-[10px] text-muted-foreground mb-0.5 font-medium uppercase tracking-wide">Users Joined</p>
          <p className="text-lg font-bold text-primary">{telegramUserCount.toLocaleString()}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Telegram users</p>
        </div>
        <div className="p-2 bg-card border border-border/50 rounded-sm">
          <p className="text-[10px] text-muted-foreground mb-0.5 font-medium uppercase tracking-wide">Bot Status</p>
          <p className="text-lg font-bold text-green-400">{settings.is_connected ? "Online" : "Offline"}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Webhook status</p>
        </div>
      </motion.div>

      {/* Quick Actions */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <SettingsCard title="Quick Actions" description="Common bot management actions">
          <div className="grid grid-cols-2 gap-2">
            <GlowButton variant="outline" className="justify-start" onClick={handleVerify} disabled={verifying}>
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              Verify Bot
            </GlowButton>
            <GlowButton variant="outline" className="justify-start" onClick={handleSetWebhook} disabled={verifying}>
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              Set Webhook
            </GlowButton>
            <GlowButton variant="outline" className="justify-start" onClick={handleCheckWebhook} disabled={verifying}>
              {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
              Check Webhook
            </GlowButton>
            <GlowButton variant="outline" className="justify-start" onClick={() => copy(`https://t.me/${settings.bot_username}`, "link")}>
              <LinkIcon className="w-4 h-4" />
              {copied === "link" ? "Copied!" : "Copy Link"}
            </GlowButton>
          </div>

          {/* Webhook info panel */}
          {webhookInfo && (
            <div className="mt-2 p-2 bg-background border border-border/50 rounded-sm space-y-1">
              <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">Webhook Info (from Telegram)</p>
              <div className="flex items-start gap-1.5">
                {webhookInfo.ok && webhookInfo.result?.url ? (
                  <CheckCircle className="w-3.5 h-3.5 text-green-400 mt-0.5 shrink-0" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 shrink-0" />
                )}
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] text-foreground break-all">
                    {webhookInfo.result?.url || "No webhook URL set on Telegram"}
                  </p>
                  {webhookInfo.result?.last_error_message && (
                    <p className="text-[10px] text-red-400">
                      Last error: {webhookInfo.result.last_error_message}
                    </p>
                  )}
                  {webhookInfo.result?.pending_update_count > 0 && (
                    <p className="text-[10px] text-yellow-400">
                      Pending updates: {webhookInfo.result.pending_update_count}
                    </p>
                  )}
                  {webhookInfo.result?.url && (
                    <p className={`text-[10px] font-medium ${webhookInfo.result.url.endsWith("/api/telegram/webhook") ? "text-green-400" : "text-red-400"}`}>
                      {webhookInfo.result.url.endsWith("/api/telegram/webhook")
                        ? "Correct path registered"
                        : "Wrong path — click Set Webhook to fix"}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </SettingsCard>
      </motion.div>

      <motion.div
        className="flex justify-end pt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
      >
        <GlowButton onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Settings"}
        </GlowButton>
      </motion.div>
    </div>
  )
}
