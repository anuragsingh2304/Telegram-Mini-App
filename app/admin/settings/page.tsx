"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  MessageSquare,
  AlertTriangle,
  Crown,
  Clock,
  Save,
  Eye,
  EyeOff,
  Check,
  Edit2,
  Loader2,
  CheckCircle,
  XCircle,
  DollarSign,
  TrendingUp,
  Key,
  Timer,
} from "lucide-react"
import { Input } from "@/components/ui/input"

interface PremiumPlan {
  id: string
  duration: string
  months: number
  price: number
  originalPrice?: number
  features: string[]
  isPopular?: boolean
}

const DEFAULT_PLANS: PremiumPlan[] = [
  { id: "1month",   duration: "1 Month",   months: 1,  price: 100, features: ["Unlimited videos", "No ads", "HD quality", "Priority support"] },
  { id: "3months",  duration: "3 Months",  months: 3,  price: 249, originalPrice: 300, features: ["Unlimited videos", "No ads", "HD quality", "Priority support", "Early access"], isPopular: true },
  { id: "6months",  duration: "6 Months",  months: 6,  price: 499, originalPrice: 600, features: ["Unlimited videos", "No ads", "4K quality", "Priority support", "Early access", "Exclusive content"] },
  { id: "12months", duration: "12 Months", months: 12, price: 899, originalPrice: 1200, features: ["Unlimited videos", "No ads", "4K quality", "24/7 support", "Early access", "Exclusive content", "Special badge"] },
]

export default function SettingsPage() {
  const supabase = createClient()

  // App settings state
  const [settingsId, setSettingsId]       = useState<string | null>(null)
  const [welcomeMessage, setWelcomeMessage] = useState("Welcome to our Video Platform! Browse through our collection of amazing videos.")
  const [dailyLimit, setDailyLimit]       = useState(10)
  const [limitMessage, setLimitMessage]   = useState("You have reached your daily limit of {limit} videos. Upgrade to Premium for unlimited access or come back tomorrow!")
  const [plans, setPlans]                 = useState<PremiumPlan[]>(DEFAULT_PLANS)
  const [editingPlan, setEditingPlan]     = useState<string | null>(null)
  const [teraboxApiKey, setTeraboxApiKey] = useState("")
  const [showTeraboxKey, setShowTeraboxKey] = useState(false)
  const [autoDeleteMinutes, setAutoDeleteMinutes] = useState(30)

  // CPM state
  const [cpmSettingsId, setCpmSettingsId] = useState<string | null>(null)
  const [cpmRate, setCpmRate]             = useState<number>(1.0)

  // UI state
  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [toast, setToast]       = useState<{ type: "success" | "error"; msg: string } | null>(null)

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 4000)
  }

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchSettings = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    // app_settings — get latest row for this user or any row (single-admin setup)
    const { data, error } = await supabase
      .from("app_settings")
      .select("id, welcome_message, daily_limit, limit_message, premium_plans, terabox_api_key, autodelete_minutes")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!error && data) {
      setSettingsId(data.id)
      if (data.welcome_message) setWelcomeMessage(data.welcome_message)
      if (data.daily_limit != null) setDailyLimit(data.daily_limit)
      if (data.limit_message) setLimitMessage(data.limit_message)
      if (data.terabox_api_key) setTeraboxApiKey(data.terabox_api_key)
      if (data.autodelete_minutes != null) setAutoDeleteMinutes(data.autodelete_minutes)
      if (data.premium_plans && Array.isArray(data.premium_plans)) {
        setPlans(prev => prev.map(plan => {
          const saved = (data.premium_plans as { id?: string; duration?: string; price?: number }[]).find(
            p => p.id === plan.id || p.duration === plan.duration
          )
          return saved?.price != null ? { ...plan, price: saved.price } : plan
        }))
      }
    }

    // cpm_settings
    const { data: cpmData } = await supabase
      .from("cpm_settings")
      .select("id, cpm_rate")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle()
    if (cpmData) {
      setCpmSettingsId(cpmData.id)
      setCpmRate(Number(cpmData.cpm_rate) || 1.0)
    }

    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); showToast("error", "Not authenticated."); return }

    const appPayload = {
      welcome_message:    welcomeMessage.trim(),
      daily_limit:        dailyLimit,
      limit_message:      limitMessage.trim(),
      terabox_api_key:    teraboxApiKey.trim() || null,
      autodelete_minutes: Math.max(1, Math.min(1440, autoDeleteMinutes)),
      premium_plans:      plans.map(p => ({ id: p.id, duration: p.duration, months: p.months, price: p.price })),
      user_id:            user.id,
      updated_at:         new Date().toISOString(),
    }

    let appError
    if (settingsId) {
      ({ error: appError } = await supabase.from("app_settings").update(appPayload).eq("id", settingsId))
    } else {
      const { data, error: err } = await supabase.from("app_settings").insert(appPayload).select("id").single()
      appError = err
      if (data) setSettingsId(data.id)
    }

    if (appError) {
      setSaving(false)
      showToast("error", "Failed to save settings: " + appError.message)
      return
    }

    // Save CPM separately
    const cpmPayload = { cpm_rate: cpmRate, user_id: user.id, updated_at: new Date().toISOString() }
    if (cpmSettingsId) {
      await supabase.from("cpm_settings").update(cpmPayload).eq("id", cpmSettingsId)
    } else {
      const { data: newCpm } = await supabase.from("cpm_settings").insert({ ...cpmPayload, created_at: new Date().toISOString() }).select("id").single()
      if (newCpm) setCpmSettingsId(newCpm.id)
    }

    setSaving(false)
    showToast("success", "Settings saved successfully.")
  }

  const updatePlanPrice = (id: string, price: number) =>
    setPlans(plans.map(p => p.id === id ? { ...p, price } : p))

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-3 grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 space-y-3">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-36 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="h-36 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-3 space-y-3">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className={`p-2.5 rounded-sm border flex items-center gap-2 text-xs font-medium ${
              toast.type === "success"
                ? "bg-green-500/10 border-green-500/30 text-green-400"
                : "bg-destructive/10 border-destructive/30 text-destructive"
            }`}
          >
            {toast.type === "success" ? <CheckCircle className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* ── Left column ── */}
        <div className="lg:col-span-2 space-y-3">

          {/* Welcome Message */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
            <SettingsCard
              title="Welcome Message"
              description="First message users see when they /start the bot"
              icon={<MessageSquare className="w-4 h-4 text-primary" />}
            >
              <div>
                <label className="text-[10px] text-muted-foreground mb-1 block">Message Text</label>
                <textarea
                  value={welcomeMessage}
                  onChange={e => setWelcomeMessage(e.target.value)}
                  rows={4}
                  placeholder="Enter welcome message..."
                  className="w-full p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Variables: {"{name}"} — User name, {"{username}"} — Username
                </p>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Daily Limit */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
            <SettingsCard
              title="Daily Video Limit"
              description="Max videos a free user can watch per day"
              icon={<AlertTriangle className="w-4 h-4 text-yellow-500" />}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Input
                    type="number" min={1} max={500}
                    value={dailyLimit}
                    onChange={e => setDailyLimit(parseInt(e.target.value) || 1)}
                    className="h-8 text-xs bg-background border-border/50 w-24"
                  />
                  <span className="text-xs text-muted-foreground">videos per day</span>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                    <span>1</span><span>250</span><span>500</span>
                  </div>
                  <input
                    type="range" min={1} max={500} value={dailyLimit}
                    onChange={e => setDailyLimit(parseInt(e.target.value))}
                    className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">Limit Reached Message</label>
                  <textarea
                    value={limitMessage}
                    onChange={e => setLimitMessage(e.target.value)}
                    rows={3}
                    className="w-full p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Variables: {"{limit}"} — daily limit, {"{remaining}"} — videos left
                  </p>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Premium Plans */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
            <SettingsCard
              title="Premium Plans"
              description="Configure subscription plan prices"
              icon={<Crown className="w-4 h-4 text-yellow-500" />}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {plans.map((plan, index) => (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.04 }}
                    className={`relative p-3 bg-background border rounded-sm ${plan.isPopular ? "border-primary" : "border-border/50"}`}
                  >
                    {plan.isPopular && (
                      <div className="absolute -top-2 left-3 px-2 py-0.5 bg-primary text-primary-foreground text-[9px] font-semibold rounded-sm">
                        POPULAR
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Clock className={`w-3.5 h-3.5 ${plan.isPopular ? "text-primary" : "text-muted-foreground"}`} />
                        <span className="text-xs font-medium">{plan.duration}</span>
                      </div>
                      <button
                        onClick={() => setEditingPlan(editingPlan === plan.id ? null : plan.id)}
                        className="p-1 hover:bg-accent rounded-sm transition-colors"
                      >
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </button>
                    </div>
                    <AnimatePresence>
                      {editingPlan === plan.id ? (
                        <motion.div
                          key="edit"
                          initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                          className="space-y-2"
                        >
                          <div>
                            <label className="text-[10px] text-muted-foreground">Price (Rs.)</label>
                            <Input
                              type="number"
                              value={plan.price}
                              onChange={e => updatePlanPrice(plan.id, parseInt(e.target.value) || 0)}
                              className="h-7 text-xs bg-card border-border/50 mt-1"
                            />
                          </div>
                          <GlowButton size="sm" className="w-full" onClick={() => setEditingPlan(null)}>
                            <Check className="w-3 h-3" /> Done
                          </GlowButton>
                        </motion.div>
                      ) : (
                        <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                          <div className="flex items-baseline gap-1">
                            <span className="text-base font-bold">Rs. {plan.price}</span>
                            {plan.originalPrice && (
                              <span className="text-[10px] text-muted-foreground line-through">Rs. {plan.originalPrice}</span>
                            )}
                          </div>
                          {plan.originalPrice && (
                            <span className="text-[10px] text-green-500">
                              Save {Math.round((1 - plan.price / plan.originalPrice) * 100)}%
                            </span>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>

          {/* Auto-Delete Time */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.10 }}>
            <SettingsCard
              title="Auto-Delete Time"
              description="How long before bot messages and video sessions are automatically deleted"
              icon={<Timer className="w-4 h-4 text-orange-400" />}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Input
                    type="number" min={1} max={1440}
                    value={autoDeleteMinutes}
                    onChange={e => setAutoDeleteMinutes(parseInt(e.target.value) || 30)}
                    className="h-8 text-xs bg-background border-border/50 w-24"
                  />
                  <span className="text-xs text-muted-foreground">minutes</span>
                  <span className="text-xs text-muted-foreground">
                    ({autoDeleteMinutes >= 60
                      ? `${Math.floor(autoDeleteMinutes / 60)}h ${autoDeleteMinutes % 60 > 0 ? `${autoDeleteMinutes % 60}m` : ""}`.trim()
                      : `${autoDeleteMinutes}m`})
                  </span>
                </div>
                <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                    <span>1m</span><span>4h</span><span>24h</span>
                  </div>
                  <input
                    type="range" min={1} max={1440} value={autoDeleteMinutes}
                    onChange={e => setAutoDeleteMinutes(parseInt(e.target.value))}
                    className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                  />
                </div>
                <div className="p-2 bg-orange-500/5 border border-orange-500/20 rounded-sm">
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Applied to: <span className="text-foreground font-medium">Link short messages</span> and <span className="text-foreground font-medium">video convert sessions</span>. The cron job uses this value to delete expired bot messages and sessions.
                  </p>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* TeraBox API Key */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.10 }}>
            <SettingsCard
              title="TeraBox API Key"
              description="xAPIverse key used to resolve TeraBox share links into stream/download URLs"
              icon={<Key className="w-4 h-4 text-blue-400" />}
            >
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">API Key</label>
                  <div className="relative">
                    <Input
                      type={showTeraboxKey ? "text" : "password"}
                      value={teraboxApiKey}
                      onChange={e => setTeraboxApiKey(e.target.value)}
                      placeholder="sk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      className="h-8 text-xs bg-background border-border/50 pr-8 font-mono"
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      onClick={() => setShowTeraboxKey(v => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={showTeraboxKey ? "Hide key" : "Show key"}
                    >
                      {showTeraboxKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
                <div className="p-2 bg-blue-500/5 border border-blue-500/20 rounded-sm space-y-1.5">
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Get your key at{" "}
                    <a href="https://xapiverse.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline underline-offset-2">xapiverse.com</a>.
                    Used by the bot and web player to fetch direct links from TeraBox share URLs.
                  </p>
                  {teraboxApiKey.trim()
                    ? <p className="text-[10px] font-medium text-green-400 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Key configured</p>
                    : <p className="text-[10px] text-amber-400 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> No key — using fallback</p>
                  }
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* CPM */}
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <SettingsCard
              title="Revenue CPM"
              description="Rate used to calculate dashboard revenue from link views"
              icon={<DollarSign className="w-4 h-4 text-green-400" />}
            >
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">CPM Rate ($ per 1,000 views)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">$</span>
                    <Input
                      type="number" step="0.01" min="0.01" max="100"
                      value={cpmRate}
                      onChange={e => setCpmRate(parseFloat(e.target.value) || 0.01)}
                      className="h-8 text-xs bg-background border-border/50 w-28"
                    />
                    <span className="text-xs text-muted-foreground">/ 1,000 views</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    10,000 views = <span className="text-green-400 font-semibold">${(cpmRate * 10).toFixed(2)}</span>
                  </p>
                </div>
                <div className="p-2 bg-green-500/5 border border-green-500/20 rounded-sm">
                  <div className="flex items-center gap-1.5 mb-2">
                    <TrendingUp className="w-3 h-3 text-green-400" />
                    <span className="text-[10px] font-medium text-green-400">Revenue Preview</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[1000, 10000, 100000].map(v => (
                      <div key={v} className="p-1.5 bg-background rounded-sm">
                        <p className="text-[9px] text-muted-foreground">{v.toLocaleString()}</p>
                        <p className="text-[11px] font-bold">${(cpmRate * v / 1000).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Save */}
          <motion.div className="flex justify-end pb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.14 }}>
            <GlowButton onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? "Saving..." : "Save All Settings"}
            </GlowButton>
          </motion.div>
        </div>

        {/* ── Right sidebar previews ── */}
        <div className="space-y-3">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
            <SettingsCard title="Welcome Preview" description="How it looks in Telegram" icon={<Eye className="w-4 h-4 text-primary" />}>
              <div className="p-3 bg-background border border-border/50 rounded-sm">
                <p className="text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                  {welcomeMessage.replace("{name}", "John").replace("{username}", "@johndoe")}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-1">
                  <button className="py-1.5 text-[10px] bg-primary/10 text-primary rounded-sm font-medium">Browse Videos</button>
                  <button className="py-1.5 text-[10px] bg-muted text-muted-foreground rounded-sm font-medium">My Profile</button>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.20 }}>
            <SettingsCard title="Limit Preview" description="Message when limit is reached" icon={<AlertTriangle className="w-4 h-4 text-yellow-500" />}>
              <div className="p-3 bg-background border border-yellow-500/20 rounded-sm space-y-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-yellow-500/10 rounded-sm shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />
                  </div>
                  <span className="text-xs font-medium">Daily Limit Reached</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  {limitMessage.replace("{limit}", String(dailyLimit)).replace("{remaining}", "0")}
                </p>
                <button className="w-full py-1.5 text-[10px] bg-primary text-primary-foreground rounded-sm font-medium flex items-center justify-center gap-1">
                  <Crown className="w-3 h-3" /> Upgrade to Premium
                </button>
              </div>
            </SettingsCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
