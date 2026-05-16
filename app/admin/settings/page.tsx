"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { ToggleSwitch } from "@/components/toggle-switch"
import { createClient } from "@/lib/supabase/client"
import {
  MessageSquare,
  AlertTriangle,
  Crown,
  Clock,
  Save,
  Eye,
  EyeOff,
  Zap,
  Gift,
  Check,
  Infinity,
  Video,
  Download,
  Star,
  Edit2,
  Trophy,
  Loader2,
  CheckCircle,
  XCircle,
  RefreshCw,
  DollarSign,
  TrendingUp,
  Key,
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
  const [settingsId, setSettingsId] = useState<string | null>(null)
  const [welcomeMessage, setWelcomeMessage] = useState("Welcome to our Video Platform! Browse through our collection of amazing videos. Join our channel for updates!")
  const [welcomeEnabled, setWelcomeEnabled] = useState(true)
  const [welcomeImage, setWelcomeImage] = useState("")
  const [dailyLimit, setDailyLimit] = useState(10)
  const [limitEnabled, setLimitEnabled] = useState(true)
  const [limitMessage, setLimitMessage] = useState("You have reached your daily limit of {limit} videos. Upgrade to Premium for unlimited access or come back tomorrow!")
  const [plans, setPlans] = useState<PremiumPlan[]>(DEFAULT_PLANS)
  const [editingPlan, setEditingPlan] = useState<string | null>(null)
  const [premiumEnabled, setPremiumEnabled] = useState(true)
  const [cpmRate, setCpmRate] = useState<number>(1.0)
  const [cpmSettingsId, setCpmSettingsId] = useState<string | null>(null)
  const [teraboxApiKey, setTeraboxApiKey] = useState<string>("")
  const [showTeraboxKey, setShowTeraboxKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null)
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
      .from("app_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()

      if (!error && data) {
        setSettingsId(data.id)
        setWelcomeMessage(data.welcome_message ?? welcomeMessage)
        setDailyLimit(data.daily_limit ?? 10)
        setLimitMessage(data.limit_message ?? limitMessage)
        setTeraboxApiKey(data.terabox_api_key ?? "")
        if (data.premium_plans && Array.isArray(data.premium_plans)) {
          setPlans(prev => prev.map(plan => {
            const saved = data.premium_plans.find((p: { id?: string; duration?: string }) =>
              p.id === plan.id || p.duration === plan.duration
            )
            return saved ? { ...plan, price: saved.price } : plan
          }))
        }
      }

      // Load CPM settings
      const { data: cpmData } = await supabase
        .from("cpm_settings")
        .select("id, cpm_rate")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle()
      if (cpmData) {
        setCpmRate(Number(cpmData.cpm_rate) ?? 1.0)
        setCpmSettingsId(cpmData.id)
      }
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const payload = {
      welcome_message:  welcomeMessage,
      daily_limit:      dailyLimit,
      limit_message:    limitMessage,
      terabox_api_key:  teraboxApiKey.trim() || null,
      premium_plans:    plans.map(p => ({ id: p.id, duration: p.duration, months: p.months, price: p.price })),
      user_id:          user.id,
    }

    let error
    if (settingsId) {
      ({ error } = await supabase.from("app_settings").update(payload).eq("id", settingsId))
    } else {
      const { data, error: err } = await supabase.from("app_settings").insert(payload).select().single()
      error = err
      if (data) setSettingsId(data.id)
    }

    setSaving(false)
    if (error) showToast("error", "Failed to save settings.")
    else {
      // Save CPM settings
      const cpmPayload = { cpm_rate: cpmRate, user_id: user.id, updated_at: new Date().toISOString() }
      if (cpmSettingsId) {
        await supabase.from("cpm_settings").update(cpmPayload).eq("id", cpmSettingsId)
      } else {
        const { data: newCpm } = await supabase.from("cpm_settings").insert(cpmPayload).select().single()
        if (newCpm) setCpmSettingsId(newCpm.id)
      }
      showToast("success", "Settings saved successfully.")
    }
  }

  const updatePlanPrice = (id: string, price: number) => {
    setPlans(plans.map(p => p.id === id ? { ...p, price } : p))
  }

  if (loading) {
    return (
      <div className="p-2 grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2 space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-40 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="h-40 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-2 space-y-3">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Main Settings */}
        <div className="lg:col-span-2 space-y-3">
          {/* Welcome Message */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <SettingsCard
              title="Welcome Message"
              description="First message users see when they start the bot"
              icon={<MessageSquare className="w-4 h-4 text-primary" />}
            >
              <SettingsRow label="Enable Welcome Message" description="Show welcome message to new users">
                <ToggleSwitch checked={welcomeEnabled} onCheckedChange={setWelcomeEnabled} />
              </SettingsRow>
              <AnimatePresence>
                {welcomeEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3 mt-2"
                  >
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Message Text</label>
                      <textarea
                        value={welcomeMessage}
                        onChange={(e) => setWelcomeMessage(e.target.value)}
                        placeholder="Enter your welcome message..."
                        className="w-full h-24 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Variables: {"{name}"} - User name, {"{username}"} - Username
                      </p>
                    </div>
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Welcome Image URL (optional)</label>
                      <Input
                        placeholder="https://example.com/welcome.jpg"
                        value={welcomeImage}
                        onChange={(e) => setWelcomeImage(e.target.value)}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Daily Limit */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
            <SettingsCard
              title="Video Limit Settings"
              description="Set daily video watch limits for free users"
              icon={<AlertTriangle className="w-4 h-4 text-yellow-500" />}
            >
              <SettingsRow label="Enable Daily Limit" description="Limit videos for non-premium users">
                <ToggleSwitch checked={limitEnabled} onCheckedChange={setLimitEnabled} />
              </SettingsRow>
              <AnimatePresence>
                {limitEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3 mt-2"
                  >
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Daily Video Limit</label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={dailyLimit}
                          onChange={(e) => setDailyLimit(parseInt(e.target.value) || 1)}
                          className="h-8 text-xs bg-background border-border/50 w-20"
                          min={1} max={100}
                        />
                        <span className="text-xs text-muted-foreground">videos per day</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>1</span><span>50</span><span>100</span>
                      </div>
                      <input
                        type="range" min="1" max="100" value={dailyLimit}
                        onChange={(e) => setDailyLimit(parseInt(e.target.value))}
                        className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Limit Reached Message</label>
                      <textarea
                        value={limitMessage}
                        onChange={(e) => setLimitMessage(e.target.value)}
                        placeholder="Message to show when limit is reached..."
                        className="w-full h-20 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        Variables: {"{limit}"} - Daily limit, {"{remaining}"} - Videos left
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Premium Plans */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <SettingsCard
              title="Premium Plans"
              description="Configure premium subscription plans"
              icon={<Crown className="w-4 h-4 text-yellow-500" />}
            >
              <SettingsRow label="Enable Premium Subscriptions" description="Allow users to purchase premium plans">
                <ToggleSwitch checked={premiumEnabled} onCheckedChange={setPremiumEnabled} />
              </SettingsRow>
              <AnimatePresence>
                {premiumEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {plans.map((plan, index) => (
                        <motion.div
                          key={plan.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: index * 0.05 }}
                          className={`relative p-3 bg-background border rounded-sm ${plan.isPopular ? "border-primary violet-glow-sm" : "border-border/50"}`}
                        >
                          {plan.isPopular && (
                            <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-primary text-primary-foreground text-[9px] font-medium rounded-sm">
                              POPULAR
                            </div>
                          )}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5">
                              <div className={`p-1 rounded-sm ${plan.isPopular ? "bg-primary/20" : "bg-muted"}`}>
                                <Clock className={`w-3 h-3 ${plan.isPopular ? "text-primary" : "text-muted-foreground"}`} />
                              </div>
                              <span className="text-xs font-medium text-foreground">{plan.duration}</span>
                            </div>
                            <button
                              onClick={() => setEditingPlan(editingPlan === plan.id ? null : plan.id)}
                              className="p-1 hover:bg-accent rounded-sm transition-colors"
                            >
                              <Edit2 className="w-3 h-3 text-muted-foreground" />
                            </button>
                          </div>
                          <div className="flex items-baseline gap-1 mb-2">
                            <span className="text-lg font-bold text-foreground">Rs. {plan.price}</span>
                            {plan.originalPrice && (
                              <span className="text-[10px] text-muted-foreground line-through">Rs. {plan.originalPrice}</span>
                            )}
                          </div>
                          <AnimatePresence>
                            {editingPlan === plan.id ? (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="space-y-2"
                              >
                                <div>
                                  <label className="text-[10px] text-muted-foreground">Price (Rs.)</label>
                                  <Input
                                    type="number"
                                    value={plan.price}
                                    onChange={(e) => updatePlanPrice(plan.id, parseInt(e.target.value) || 0)}
                                    className="h-7 text-xs bg-card border-border/50"
                                  />
                                </div>
                                <GlowButton size="sm" className="w-full" onClick={() => setEditingPlan(null)}>
                                  <Check className="w-3 h-3" /> Done
                                </GlowButton>
                              </motion.div>
                            ) : (
                              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
                                {plan.features.slice(0, 3).map((f, i) => (
                                  <div key={i} className="flex items-center gap-1">
                                    <Check className="w-3 h-3 text-primary" />
                                    <span className="text-[10px] text-muted-foreground">{f}</span>
                                  </div>
                                ))}
                                {plan.features.length > 3 && (
                                  <span className="text-[10px] text-primary">+{plan.features.length - 3} more</span>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                          {plan.originalPrice && (
                            <div className="mt-2 pt-2 border-t border-border/30">
                              <span className="text-[10px] text-green-500">
                                Save {Math.round((1 - plan.price / plan.originalPrice) * 100)}%
                              </span>
                            </div>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* TeraBox API Key */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.10 }}>
            <SettingsCard
              title="TeraBox API Key"
              description="xAPIverse API key used to resolve TeraBox share links into streamable/downloadable URLs"
              icon={<Key className="w-4 h-4 text-blue-400" />}
            >
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">API Key (xAPIverse)</label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showTeraboxKey ? "text" : "password"}
                        value={teraboxApiKey}
                        onChange={(e) => setTeraboxApiKey(e.target.value)}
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
                        {showTeraboxKey
                          ? <EyeOff className="w-3.5 h-3.5" />
                          : <Eye className="w-3.5 h-3.5" />
                        }
                      </button>
                    </div>
                  </div>
                </div>
                <div className="p-2 bg-blue-500/5 border border-blue-500/20 rounded-sm space-y-1">
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    Get your API key from{" "}
                    <a href="https://xapiverse.com" target="_blank" rel="noopener noreferrer" className="text-blue-400 underline underline-offset-2">
                      xapiverse.com
                    </a>
                    . This key is used by the Telegram bot and the web player to fetch direct stream and download links from TeraBox share URLs.
                  </p>
                  {teraboxApiKey.trim() && (
                    <p className="text-[10px] font-medium text-green-400 flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Key configured
                    </p>
                  )}
                  {!teraboxApiKey.trim() && (
                    <p className="text-[10px] text-amber-400 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> No key set — using default fallback key
                    </p>
                  )}
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* CPM Settings */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
            <SettingsCard
              title="Revenue CPM Settings"
              description="Set your CPM rate to calculate dashboard revenue from views"
              icon={<DollarSign className="w-4 h-4 text-green-400" />}
            >
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">CPM Rate ($ per 1,000 views)</label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">$</span>
                    <Input
                      type="number"
                      step="0.01"
                      min="0.01"
                      max="100"
                      value={cpmRate}
                      onChange={(e) => setCpmRate(parseFloat(e.target.value) || 0.01)}
                      className="h-8 text-xs bg-background border-border/50 w-28"
                    />
                    <span className="text-xs text-muted-foreground">per 1,000 views</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    At this rate, 10,000 views = <span className="text-green-400 font-medium">${(cpmRate * 10).toFixed(2)}</span> revenue
                  </p>
                </div>
                <div className="p-2 bg-green-500/5 border border-green-500/20 rounded-sm">
                  <div className="flex items-center gap-1.5 mb-1">
                    <TrendingUp className="w-3 h-3 text-green-400" />
                    <span className="text-[10px] font-medium text-green-400">Revenue Preview</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[1000, 10000, 100000].map(views => (
                      <div key={views} className="p-1.5 bg-background rounded-sm">
                        <p className="text-[9px] text-muted-foreground">{views.toLocaleString()} views</p>
                        <p className="text-[10px] font-bold text-foreground">${(cpmRate * views / 1000).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Save */}
          <motion.div className="flex justify-end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
            <GlowButton onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? "Saving..." : "Save All Settings"}
            </GlowButton>
          </motion.div>
        </div>

        {/* Right Sidebar - Previews */}
        <div className="space-y-3">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <SettingsCard title="Welcome Preview" description="How the welcome message looks" icon={<Eye className="w-4 h-4 text-primary" />}>
              <div className="p-3 bg-background border border-border/50 rounded-sm">
                {welcomeImage && (
                  <div className="aspect-video bg-muted rounded-sm mb-2 flex items-center justify-center">
                    <span className="text-[10px] text-muted-foreground">Image Preview</span>
                  </div>
                )}
                <p className="text-xs text-foreground whitespace-pre-wrap">
                  {welcomeMessage.replace("{name}", "John").replace("{username}", "@johndoe")}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-1">
                  <button className="py-1.5 text-[10px] bg-primary/10 text-primary rounded-sm">Browse Videos</button>
                  <button className="py-1.5 text-[10px] bg-muted text-muted-foreground rounded-sm">My Profile</button>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <SettingsCard title="Limit Message Preview" description="Message when limit is reached" icon={<AlertTriangle className="w-4 h-4 text-yellow-500" />}>
              <div className="p-3 bg-background border border-yellow-500/20 rounded-sm">
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-yellow-500/10 rounded-sm">
                    <AlertTriangle className="w-4 h-4 text-yellow-500" />
                  </div>
                  <span className="text-xs font-medium text-foreground">Daily Limit Reached</span>
                </div>
                <p className="text-[10px] text-muted-foreground">
                  {limitMessage.replace("{limit}", dailyLimit.toString()).replace("{remaining}", "0")}
                </p>
                <button className="w-full mt-3 py-1.5 text-[10px] bg-primary text-primary-foreground rounded-sm flex items-center justify-center gap-1">
                  <Crown className="w-3 h-3" /> Upgrade to Premium
                </button>
              </div>
            </SettingsCard>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <SettingsCard title="Premium Benefits" description="What premium users get">
              <div className="space-y-2">
                {[
                  { icon: Infinity, label: "Unlimited videos", desc: "No daily limits" },
                  { icon: Zap, label: "Ad-free experience", desc: "No interruptions" },
                  { icon: Video, label: "4K quality", desc: "Best resolution" },
                  { icon: Download, label: "Downloads", desc: "Watch offline" },
                  { icon: Star, label: "Exclusive content", desc: "Premium only" },
                  { icon: Trophy, label: "Special badge", desc: "Stand out" },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-2 p-1.5 rounded-sm hover:bg-accent/50 transition-colors">
                    <div className="w-6 h-6 rounded-sm bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-3 h-3 text-primary" />
                    </div>
                    <div>
                      <p className="text-[10px] font-medium text-foreground">{item.label}</p>
                      <p className="text-[9px] text-muted-foreground">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
