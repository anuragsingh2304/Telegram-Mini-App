"use client"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { useTheme } from "next-themes"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  Moon,
  Sun,
  Palette,
  Maximize2,
  Minimize2,
  Sparkles,
  Save,
  Monitor,
  Check,
  RotateCcw,
  Eye,
  Loader2,
  CheckCircle,
  XCircle
} from "lucide-react"

interface ThemeColor {
  name: string
  hue: number
  hsl: string
}

const themeColors: ThemeColor[] = [
  { name: "Violet",  hue: 280, hsl: "hsl(263, 70%, 55%)" },
  { name: "Purple",  hue: 295, hsl: "hsl(280, 70%, 55%)" },
  { name: "Blue",    hue: 250, hsl: "hsl(217, 91%, 55%)" },
  { name: "Cyan",    hue: 200, hsl: "hsl(192, 91%, 50%)" },
  { name: "Teal",    hue: 175, hsl: "hsl(172, 66%, 45%)" },
  { name: "Green",   hue: 145, hsl: "hsl(142, 71%, 45%)" },
  { name: "Emerald", hue: 160, hsl: "hsl(160, 84%, 42%)" },
  { name: "Rose",    hue: 10,  hsl: "hsl(350, 89%, 60%)" },
  { name: "Pink",    hue: 350, hsl: "hsl(330, 81%, 65%)" },
  { name: "Orange",  hue: 50,  hsl: "hsl(25, 95%, 58%)"  },
  { name: "Amber",   hue: 70,  hsl: "hsl(38, 92%, 55%)"  },
  { name: "Red",     hue: 25,  hsl: "hsl(0, 72%, 55%)"   },
]

export default function ThemesPage() {
  const { theme, setTheme } = useTheme()
  const [selectedColor, setSelectedColor] = useState<ThemeColor>(themeColors[0])
  const [customHue, setCustomHue] = useState(263)
  const [useCustomColor, setUseCustomColor] = useState(false)
  const [animationsEnabled, setAnimationsEnabled] = useState(true)
  const [glowEffects, setGlowEffects] = useState(true)
  const [uiDensity, setUiDensity] = useState<"compact" | "comfortable">("compact")
  const [saturation, setSaturation] = useState(70)
  const [lightness, setLightness] = useState(50)
  const [themeSettingsId, setThemeSettingsId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null)
  const supabase = createClient()

  const showToast = (type: "success" | "error", msg: string) => {
    setToast({ type, msg })
    setTimeout(() => setToast(null), 3000)
  }

  const fetchTheme = useCallback(async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return }

    const { data, error } = await supabase
      .from("theme_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle()

    if (!error && data) {
      setThemeSettingsId(data.id)
      const found = themeColors.find(c => c.name === data.color_name)
      if (found) setSelectedColor(found)
      setCustomHue(data.custom_hue ?? 263)
      setUseCustomColor(data.use_custom_color ?? false)
      setSaturation(data.saturation ?? 70)
      setLightness(data.lightness ?? 50)
      setAnimationsEnabled(data.animations_enabled ?? true)
      setGlowEffects(data.glow_effects ?? true)
      setUiDensity(data.ui_density ?? "compact")
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchTheme() }, [fetchTheme])

  // Apply theme color to CSS variables whenever settings change
  useEffect(() => {
    const root = document.documentElement
    const hue = useCustomColor ? customHue : selectedColor.hue
    const l = lightness / 100
    const c = (saturation / 100) * 0.25
    root.style.setProperty("--primary", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--ring", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--sidebar-primary", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--violet-glow", `0 0 25px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue} / 0.35)`)
    root.style.setProperty("--violet-glow-sm", `0 0 12px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue} / 0.25)`)
  }, [selectedColor, customHue, useCustomColor, saturation, lightness])

  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    const payload = {
      color_name: useCustomColor ? "Custom" : selectedColor.name,
      custom_hue: customHue,
      use_custom_color: useCustomColor,
      saturation,
      lightness,
      animations_enabled: animationsEnabled,
      glow_effects: glowEffects,
      ui_density: uiDensity,
      user_id: user.id,
    }

    let error
    if (themeSettingsId) {
      ({ error } = await supabase.from("theme_settings").update(payload).eq("id", themeSettingsId))
    } else {
      const { data, error: err } = await supabase.from("theme_settings").insert(payload).select().single()
      error = err
      if (data) setThemeSettingsId(data.id)
    }

    setSaving(false)
    if (error) showToast("error", "Failed to save theme.")
    else showToast("success", "Theme saved successfully.")
  }

  const resetToDefault = () => {
    setSelectedColor(themeColors[0])
    setCustomHue(263)
    setUseCustomColor(false)
    setSaturation(70)
    setLightness(50)
  }

  const currentHue = useCustomColor ? customHue : selectedColor.hue
  const previewColor = `hsl(${Math.round(currentHue * 1.3) % 360}, ${saturation}%, ${lightness}%)`

  const themeOptions = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark",  label: "Dark",  icon: Moon },
    { id: "system",label: "System",icon: Monitor },
  ]

  const densityOptions = [
    { id: "compact",      label: "Compact",     icon: Minimize2 },
    { id: "comfortable",  label: "Comfortable", icon: Maximize2 },
  ]

  if (loading) {
    return (
      <div className="p-2 max-w-3xl mx-auto space-y-3">
        {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-card border border-border/50 rounded-sm animate-pulse" />)}
      </div>
    )
  }

  return (
    <div className="p-2 space-y-3 max-w-3xl mx-auto">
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

      {/* Appearance */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <SettingsCard
          title="Appearance"
          description="Choose your preferred color scheme"
          icon={<Sun className="w-4 h-4 text-primary" />}
        >
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((opt) => (
              <motion.button
                key={opt.id}
                onClick={() => setTheme(opt.id)}
                className={`p-3 rounded-sm border transition-all ${theme === opt.id ? "border-primary bg-primary/10 violet-glow-sm" : "border-border/50 hover:border-primary/30"}`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <opt.icon className={`w-5 h-5 mx-auto mb-1.5 ${theme === opt.id ? "text-primary" : "text-muted-foreground"}`} />
                <p className={`text-xs font-medium ${theme === opt.id ? "text-foreground" : "text-muted-foreground"}`}>{opt.label}</p>
              </motion.button>
            ))}
          </div>
        </SettingsCard>
      </motion.div>

      {/* Theme Color */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <SettingsCard
          title="Theme Color"
          description="Choose your brand color for the entire app"
          icon={<Palette className="w-4 h-4 text-primary" />}
        >
          {/* Preset Colors */}
          <div className="mb-4">
            <label className="text-[10px] text-muted-foreground mb-2 block">Preset Colors</label>
            <div className="grid grid-cols-6 gap-2">
              {themeColors.map((color) => (
                <motion.button
                  key={color.name}
                  onClick={() => { setSelectedColor(color); setUseCustomColor(false) }}
                  className={`relative aspect-square rounded-sm transition-all ${!useCustomColor && selectedColor.name === color.name ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : "hover:scale-105"}`}
                  style={{ backgroundColor: color.hsl }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  title={color.name}
                >
                  {!useCustomColor && selectedColor.name === color.name && (
                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute inset-0 flex items-center justify-center">
                      <Check className="w-4 h-4 text-white drop-shadow-md" />
                    </motion.div>
                  )}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Custom Color */}
          <div className="space-y-3 pt-3 border-t border-border/30">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-foreground">Custom Color</p>
                <p className="text-[10px] text-muted-foreground">Fine-tune your theme color</p>
              </div>
              <ToggleSwitch checked={useCustomColor} onCheckedChange={setUseCustomColor} />
            </div>

            {useCustomColor && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Hue</label>
                    <span className="text-[10px] text-foreground">{customHue}deg</span>
                  </div>
                  <input
                    type="range" min="0" max="360" value={customHue}
                    onChange={(e) => setCustomHue(parseInt(e.target.value))}
                    className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-foreground [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md"
                    style={{ background: "linear-gradient(to right, hsl(0,70%,50%), hsl(60,70%,50%), hsl(120,70%,50%), hsl(180,70%,50%), hsl(240,70%,50%), hsl(300,70%,50%), hsl(360,70%,50%))" }}
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Saturation</label>
                    <span className="text-[10px] text-foreground">{saturation}%</span>
                  </div>
                  <input
                    type="range" min="20" max="100" value={saturation}
                    onChange={(e) => setSaturation(parseInt(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                    style={{ background: `linear-gradient(to right, hsl(${Math.round(currentHue*1.3)%360},20%,${lightness}%), hsl(${Math.round(currentHue*1.3)%360},100%,${lightness}%))` }}
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Lightness</label>
                    <span className="text-[10px] text-foreground">{lightness}%</span>
                  </div>
                  <input
                    type="range" min="30" max="70" value={lightness}
                    onChange={(e) => setLightness(parseInt(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                    style={{ background: `linear-gradient(to right, hsl(${Math.round(currentHue*1.3)%360},${saturation}%,30%), hsl(${Math.round(currentHue*1.3)%360},${saturation}%,70%))` }}
                  />
                </div>
              </motion.div>
            )}

            {/* Color Preview */}
            <div className="flex items-center gap-3 p-2 bg-background border border-border/50 rounded-sm">
              <div className="w-10 h-10 rounded-sm" style={{ backgroundColor: previewColor }} />
              <div className="flex-1">
                <p className="text-xs font-medium text-foreground">{useCustomColor ? "Custom Color" : selectedColor.name}</p>
                <p className="text-[10px] text-muted-foreground font-mono">hsl({currentHue}, {saturation}%, {lightness}%)</p>
              </div>
              <button onClick={resetToDefault} className="p-1.5 hover:bg-accent rounded-sm transition-colors" title="Reset to default">
                <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* UI Density */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <SettingsCard title="UI Density" description="Choose how compact the interface should be">
          <div className="grid grid-cols-2 gap-2">
            {densityOptions.map((opt) => (
              <motion.button
                key={opt.id}
                onClick={() => setUiDensity(opt.id as "compact" | "comfortable")}
                className={`p-3 rounded-sm border transition-all ${uiDensity === opt.id ? "border-primary bg-primary/10" : "border-border/50 hover:border-primary/30"}`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <opt.icon className={`w-5 h-5 mx-auto mb-1.5 ${uiDensity === opt.id ? "text-primary" : "text-muted-foreground"}`} />
                <p className={`text-xs font-medium ${uiDensity === opt.id ? "text-foreground" : "text-muted-foreground"}`}>{opt.label}</p>
              </motion.button>
            ))}
          </div>
        </SettingsCard>
      </motion.div>

      {/* Effects */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <SettingsCard title="Effects" description="Toggle visual effects and animations" icon={<Sparkles className="w-4 h-4 text-primary" />}>
          <SettingsRow label="Animations" description="Enable smooth transitions and animations">
            <ToggleSwitch checked={animationsEnabled} onCheckedChange={setAnimationsEnabled} />
          </SettingsRow>
          <SettingsRow label="Glow Effects" description="Enable glow effects on interactive elements">
            <ToggleSwitch checked={glowEffects} onCheckedChange={setGlowEffects} />
          </SettingsRow>
        </SettingsCard>
      </motion.div>

      {/* Live Preview */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <SettingsCard title="Live Preview" description="See how your theme looks" icon={<Eye className="w-4 h-4 text-primary" />}>
          <div className="p-3 rounded-sm bg-background border border-border/50 space-y-3">
            <div className="flex items-center gap-2 p-2 bg-card border border-border/30 rounded-sm">
              <div className="w-6 h-6 rounded-sm flex items-center justify-center" style={{ backgroundColor: previewColor }}>
                <span className="text-[8px] font-bold text-white">TS</span>
              </div>
              <span className="text-xs font-medium text-foreground">TeleStream</span>
              <div className="ml-auto flex gap-1">
                <div className="w-5 h-5 rounded-sm bg-muted" />
                <div className="w-5 h-5 rounded-sm bg-muted" />
              </div>
            </div>
            <div className="p-2 bg-card border border-border/30 rounded-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-sm opacity-20" style={{ backgroundColor: previewColor }} />
                <div className="flex-1">
                  <div className="h-2 w-24 bg-muted rounded-sm mb-1" />
                  <div className="h-1.5 w-16 bg-muted/50 rounded-sm" />
                </div>
              </div>
              <div className="flex gap-2">
                <button className="flex-1 py-1.5 text-[10px] rounded-sm text-white font-medium" style={{ backgroundColor: previewColor }}>Primary</button>
                <button className="flex-1 py-1.5 text-[10px] rounded-sm border font-medium" style={{ borderColor: previewColor, color: previewColor }}>Outline</button>
                <button className="flex-1 py-1.5 text-[10px] rounded-sm bg-muted text-muted-foreground font-medium">Ghost</button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {["Active", "Pending", "Featured"].map((tag) => (
                <span key={tag} className="px-1.5 py-0.5 text-[10px] rounded-sm" style={{ backgroundColor: previewColor + "22", color: previewColor }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Save */}
      <motion.div className="flex gap-2 justify-end pt-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }}>
        <GlowButton variant="outline" onClick={resetToDefault}>
          <RotateCcw className="w-4 h-4" />
          Reset
        </GlowButton>
        <GlowButton onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Theme"}
        </GlowButton>
      </motion.div>
    </div>
  )
}
