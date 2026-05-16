"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { useTheme } from "next-themes"
import { SettingsCard } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  Moon,
  Sun,
  Palette,
  Save,
  Monitor,
  RotateCcw,
  Eye,
  Loader2,
  CheckCircle,
  XCircle,
} from "lucide-react"

// Default custom color
const DEFAULT_HUE        = 263
const DEFAULT_SATURATION = 70
const DEFAULT_LIGHTNESS  = 55

export default function ThemesPage() {
  const { theme, setTheme } = useTheme()
  const supabase = createClient()

  const [themeSettingsId, setThemeSettingsId] = useState<string | null>(null)
  const [customHue,    setCustomHue]    = useState(DEFAULT_HUE)
  const [saturation,   setSaturation]   = useState(DEFAULT_SATURATION)
  const [lightness,    setLightness]    = useState(DEFAULT_LIGHTNESS)

  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [toast,   setToast]   = useState<{ type: "success" | "error"; msg: string } | null>(null)

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 4000)
  }

  // ── Apply CSS variables live ───────────────────────────────────────────────
  useEffect(() => {
    const root = document.documentElement
    const l = lightness / 100
    const c = (saturation / 100) * 0.25
    root.style.setProperty("--primary",          `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${customHue})`)
    root.style.setProperty("--ring",             `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${customHue})`)
    root.style.setProperty("--sidebar-primary",  `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${customHue})`)
    root.style.setProperty("--violet-glow",    `0 0 25px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${customHue} / 0.35)`)
    root.style.setProperty("--violet-glow-sm", `0 0 12px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${customHue} / 0.25)`)
  }, [customHue, saturation, lightness])

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchTheme = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from("theme_settings")
      .select("id, custom_hue, saturation, lightness, theme_mode")
      .eq("user_id", user.id)
      .maybeSingle()

    if (!error && data) {
      setThemeSettingsId(data.id)
      const hue = data.custom_hue   ?? DEFAULT_HUE
      const sat = data.saturation   ?? DEFAULT_SATURATION
      const lit = data.lightness    ?? DEFAULT_LIGHTNESS
      setCustomHue(hue)
      setSaturation(sat)
      setLightness(lit)
      if (data.theme_mode) setTheme(data.theme_mode)
      // Seed localStorage so ThemeInitializer works on subsequent refreshes
      try {
        localStorage.setItem("app_theme_colors", JSON.stringify({ hue, saturation: sat, lightness: lit }))
      } catch {}
    }
    setLoading(false)
  }, [supabase, setTheme])

  useEffect(() => { fetchTheme() }, [fetchTheme])

  // ── Save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const payload = {
      custom_hue:   customHue,
      color_hue:    customHue,   // keep both columns in sync
      color_name:   "Custom",
      saturation,
      lightness,
      use_custom_color:  true,
      theme_mode:        theme ?? "dark",
      enable_animations: true,
      enable_glow:       true,
      enable_blur:       true,
      updated_at:        new Date().toISOString(),
      user_id:           user.id,
    }

    let error
    if (themeSettingsId) {
      ({ error } = await supabase.from("theme_settings").update(payload).eq("id", themeSettingsId))
    } else {
      const { data, error: err } = await supabase.from("theme_settings").insert(payload).select("id").single()
      error = err
      if (data) setThemeSettingsId(data.id)
    }

    setSaving(false)
    if (error) {
      showToast("error", "Failed to save theme: " + error.message)
    } else {
      // Persist to localStorage so ThemeInitializer can apply on next page load
      try {
        localStorage.setItem("app_theme_colors", JSON.stringify({
          hue:        customHue,
          saturation,
          lightness,
        }))
      } catch {}
      showToast("success", "Theme saved successfully.")
    }
  }

  const resetToDefault = () => {
    setCustomHue(DEFAULT_HUE)
    setSaturation(DEFAULT_SATURATION)
    setLightness(DEFAULT_LIGHTNESS)
  }

  const previewColor = `hsl(${customHue}, ${saturation}%, ${lightness}%)`

  const themeOptions = [
    { id: "light",  label: "Light",  icon: Sun },
    { id: "dark",   label: "Dark",   icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ]

  if (loading) {
    return (
      <div className="p-3 max-w-2xl mx-auto space-y-3">
        {[1, 2, 3].map(i => <div key={i} className="h-36 bg-card border border-border/50 rounded-sm animate-pulse" />)}
      </div>
    )
  }

  return (
    <div className="p-3 space-y-3 max-w-2xl mx-auto">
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

      {/* Appearance — Light / Dark / System */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <SettingsCard
          title="Appearance"
          description="Choose your preferred color scheme"
          icon={<Sun className="w-4 h-4 text-primary" />}
        >
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map(opt => (
              <motion.button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`p-3 rounded-sm border transition-all flex flex-col items-center gap-1.5 ${
                  theme === opt.id
                    ? "border-primary bg-primary/10"
                    : "border-border/50 hover:border-primary/30"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
              >
                <opt.icon className={`w-5 h-5 ${theme === opt.id ? "text-primary" : "text-muted-foreground"}`} />
                <p className={`text-xs font-medium ${theme === opt.id ? "text-foreground" : "text-muted-foreground"}`}>
                  {opt.label}
                </p>
              </motion.button>
            ))}
          </div>
        </SettingsCard>
      </motion.div>

      {/* Custom Color */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <SettingsCard
          title="Theme Color"
          description="Customize your brand accent color with fine-grained control"
          icon={<Palette className="w-4 h-4 text-primary" />}
        >
          <div className="space-y-4">
            {/* Hue */}
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-[10px] text-muted-foreground font-medium">Hue</label>
                <span className="text-[10px] text-foreground font-mono">{customHue}°</span>
              </div>
              <input
                type="range" min={0} max={360} value={customHue}
                onChange={e => setCustomHue(parseInt(e.target.value))}
                className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-foreground [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md"
                style={{ background: "linear-gradient(to right, hsl(0,70%,55%), hsl(60,70%,55%), hsl(120,70%,55%), hsl(180,70%,55%), hsl(240,70%,55%), hsl(300,70%,55%), hsl(360,70%,55%))" }}
              />
            </div>

            {/* Saturation */}
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-[10px] text-muted-foreground font-medium">Saturation</label>
                <span className="text-[10px] text-foreground font-mono">{saturation}%</span>
              </div>
              <input
                type="range" min={20} max={100} value={saturation}
                onChange={e => setSaturation(parseInt(e.target.value))}
                className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md"
                style={{ background: `linear-gradient(to right, hsl(${customHue},20%,${lightness}%), hsl(${customHue},100%,${lightness}%))` }}
              />
            </div>

            {/* Lightness */}
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-[10px] text-muted-foreground font-medium">Lightness</label>
                <span className="text-[10px] text-foreground font-mono">{lightness}%</span>
              </div>
              <input
                type="range" min={30} max={75} value={lightness}
                onChange={e => setLightness(parseInt(e.target.value))}
                className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md"
                style={{ background: `linear-gradient(to right, hsl(${customHue},${saturation}%,30%), hsl(${customHue},${saturation}%,75%))` }}
              />
            </div>

            {/* Color preview */}
            <div className="flex items-center gap-3 p-2.5 bg-background border border-border/50 rounded-sm">
              <div className="w-12 h-12 rounded-sm shadow-sm flex-shrink-0" style={{ backgroundColor: previewColor }} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground">Custom Color</p>
                <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                  hsl({customHue}, {saturation}%, {lightness}%)
                </p>
              </div>
              <button
                onClick={resetToDefault}
                className="p-1.5 hover:bg-accent rounded-sm transition-colors flex-shrink-0"
                title="Reset to default"
              >
                <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Live Preview */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.10 }}>
        <SettingsCard title="Live Preview" description="See how your color looks across UI elements" icon={<Eye className="w-4 h-4 text-primary" />}>
          <div className="p-3 rounded-sm bg-background border border-border/50 space-y-3">
            {/* Header bar */}
            <div className="flex items-center gap-2 p-2 bg-card border border-border/30 rounded-sm">
              <div className="w-6 h-6 rounded-sm flex items-center justify-center" style={{ backgroundColor: previewColor }}>
                <span className="text-[8px] font-bold text-white">TS</span>
              </div>
              <span className="text-xs font-medium">TeleStream Admin</span>
              <div className="ml-auto flex gap-1">
                <div className="w-5 h-5 rounded-sm bg-muted" />
                <div className="w-5 h-5 rounded-sm bg-muted" />
              </div>
            </div>
            {/* Buttons row */}
            <div className="flex gap-2">
              <button className="flex-1 py-1.5 text-[10px] rounded-sm text-white font-semibold" style={{ backgroundColor: previewColor }}>
                Primary
              </button>
              <button className="flex-1 py-1.5 text-[10px] rounded-sm border font-semibold" style={{ borderColor: previewColor, color: previewColor }}>
                Outline
              </button>
              <button className="flex-1 py-1.5 text-[10px] rounded-sm bg-muted text-muted-foreground font-semibold">
                Ghost
              </button>
            </div>
            {/* Tags */}
            <div className="flex flex-wrap gap-1.5">
              {["Active", "Pending", "Featured", "New"].map(tag => (
                <span key={tag} className="px-2 py-0.5 text-[10px] rounded-sm font-medium"
                  style={{ backgroundColor: previewColor + "22", color: previewColor }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Save */}
      <motion.div className="flex gap-2 justify-end pb-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
        <GlowButton variant="outline" onClick={resetToDefault}>
          <RotateCcw className="w-4 h-4" /> Reset
        </GlowButton>
        <GlowButton onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Theme"}
        </GlowButton>
      </motion.div>
    </div>
  )
}
