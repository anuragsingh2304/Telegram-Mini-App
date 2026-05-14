"use client"

import { motion } from "framer-motion"
import { useState, useEffect } from "react"
import { useTheme } from "next-themes"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import { GlowButton } from "@/components/glow-button"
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
  Paintbrush
} from "lucide-react"

interface ThemeColor {
  name: string
  hue: number
  oklch: string
  hsl: string
}

const themeColors: ThemeColor[] = [
  { name: "Violet", hue: 280, oklch: "oklch(0.65 0.25 280)", hsl: "hsl(263, 70%, 55%)" },
  { name: "Purple", hue: 295, oklch: "oklch(0.6 0.25 295)", hsl: "hsl(280, 70%, 55%)" },
  { name: "Blue", hue: 250, oklch: "oklch(0.6 0.22 250)", hsl: "hsl(217, 91%, 55%)" },
  { name: "Cyan", hue: 200, oklch: "oklch(0.7 0.15 200)", hsl: "hsl(192, 91%, 50%)" },
  { name: "Teal", hue: 175, oklch: "oklch(0.65 0.15 175)", hsl: "hsl(172, 66%, 45%)" },
  { name: "Green", hue: 145, oklch: "oklch(0.65 0.2 145)", hsl: "hsl(142, 71%, 45%)" },
  { name: "Emerald", hue: 160, oklch: "oklch(0.6 0.18 160)", hsl: "hsl(160, 84%, 42%)" },
  { name: "Rose", hue: 10, oklch: "oklch(0.65 0.22 10)", hsl: "hsl(350, 89%, 60%)" },
  { name: "Pink", hue: 350, oklch: "oklch(0.7 0.2 350)", hsl: "hsl(330, 81%, 65%)" },
  { name: "Orange", hue: 50, oklch: "oklch(0.75 0.18 50)", hsl: "hsl(25, 95%, 58%)" },
  { name: "Amber", hue: 70, oklch: "oklch(0.8 0.16 70)", hsl: "hsl(38, 92%, 55%)" },
  { name: "Red", hue: 25, oklch: "oklch(0.6 0.23 25)", hsl: "hsl(0, 72%, 55%)" },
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

  const themeOptions = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ]

  const densityOptions = [
    { id: "compact", label: "Compact", icon: Minimize2 },
    { id: "comfortable", label: "Comfortable", icon: Maximize2 },
  ]

  // Apply theme color to CSS variables
  useEffect(() => {
    const root = document.documentElement
    const hue = useCustomColor ? customHue : selectedColor.hue
    const l = lightness / 100
    const c = (saturation / 100) * 0.25
    
    // Update primary color CSS variables using oklch
    root.style.setProperty("--primary", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--ring", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--chart-1", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    root.style.setProperty("--sidebar-primary", `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue})`)
    
    // Update glow colors
    root.style.setProperty("--violet-glow", `0 0 25px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue} / 0.35)`)
    root.style.setProperty("--violet-glow-sm", `0 0 12px oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue} / 0.25)`)
  }, [selectedColor, customHue, useCustomColor, saturation, lightness])

  const resetToDefault = () => {
    setSelectedColor(themeColors[0])
    setCustomHue(263)
    setUseCustomColor(false)
    setSaturation(70)
    setLightness(50)
  }

  const currentHue = useCustomColor ? customHue : selectedColor.hue
  const l = lightness / 100
  const c = (saturation / 100) * 0.25
  // Use HSL for preview display (oklch is applied to CSS vars)
  const hslHue = Math.round(currentHue * 1.3) % 360 // Approximate conversion
  const previewColorHsl = `hsl(${hslHue}, ${saturation}%, ${lightness}%)`
  const previewColor = previewColorHsl

  return (
    <div className="p-2 space-y-3 max-w-3xl mx-auto">
      {/* Theme Mode */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <SettingsCard
          title="Appearance"
          description="Choose your preferred color scheme"
          icon={<Sun className="w-4 h-4 text-primary" />}
        >
          <div className="grid grid-cols-3 gap-2">
            {themeOptions.map((option) => (
              <motion.button
                key={option.id}
                onClick={() => setTheme(option.id)}
                className={`p-3 rounded-sm border transition-all ${
                  theme === option.id
                    ? "border-primary bg-primary/10 violet-glow-sm"
                    : "border-border/50 hover:border-primary/30"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <option.icon className={`w-5 h-5 mx-auto mb-1.5 ${
                  theme === option.id ? "text-primary" : "text-muted-foreground"
                }`} />
                <p className={`text-xs font-medium ${
                  theme === option.id ? "text-foreground" : "text-muted-foreground"
                }`}>
                  {option.label}
                </p>
              </motion.button>
            ))}
          </div>
        </SettingsCard>
      </motion.div>

      {/* Theme Color */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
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
                  onClick={() => {
                    setSelectedColor(color)
                    setUseCustomColor(false)
                  }}
                  className={`relative aspect-square rounded-sm transition-all ${
                    !useCustomColor && selectedColor.name === color.name
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.hsl }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  title={color.name}
                >
                  {!useCustomColor && selectedColor.name === color.name && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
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
              <ToggleSwitch
                checked={useCustomColor}
                onCheckedChange={setUseCustomColor}
              />
            </div>

            {useCustomColor && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="space-y-3"
              >
                {/* Hue Slider */}
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Hue</label>
                    <span className="text-[10px] text-foreground">{customHue}deg</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={customHue}
                    onChange={(e) => setCustomHue(parseInt(e.target.value))}
                    className="w-full h-3 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-foreground [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-md"
                    style={{
                      background: `linear-gradient(to right, 
                        hsl(0, 70%, 50%), 
                        hsl(60, 70%, 50%), 
                        hsl(120, 70%, 50%), 
                        hsl(180, 70%, 50%), 
                        hsl(240, 70%, 50%), 
                        hsl(300, 70%, 50%), 
                        hsl(360, 70%, 50%)
                      )`
                    }}
                  />
                </div>

                {/* Saturation Slider */}
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Saturation</label>
                    <span className="text-[10px] text-foreground">{saturation}%</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={saturation}
                    onChange={(e) => setSaturation(parseInt(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                    style={{
                      background: `linear-gradient(to right, hsl(${currentHue * 1.3}, 20%, ${lightness}%), hsl(${currentHue * 1.3}, 100%, ${lightness}%))`
                    }}
                  />
                </div>

                {/* Lightness Slider */}
                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-[10px] text-muted-foreground">Lightness</label>
                    <span className="text-[10px] text-foreground">{lightness}%</span>
                  </div>
                  <input
                    type="range"
                    min="30"
                    max="70"
                    value={lightness}
                    onChange={(e) => setLightness(parseInt(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                    style={{
                      background: `linear-gradient(to right, hsl(${currentHue * 1.3}, ${saturation}%, 30%), hsl(${currentHue * 1.3}, ${saturation}%, 70%))`
                    }}
                  />
                </div>
              </motion.div>
            )}

            {/* Color Preview */}
            <div className="flex items-center gap-3 p-2 bg-background border border-border/50 rounded-sm">
              <div
                className="w-10 h-10 rounded-sm"
                style={{ backgroundColor: previewColor }}
              />
              <div className="flex-1">
                <p className="text-xs font-medium text-foreground">
                  {useCustomColor ? "Custom Color" : selectedColor.name}
                </p>
                <p className="text-[10px] text-muted-foreground font-mono">
                  hsl({currentHue}, {saturation}%, {lightness}%)
                </p>
              </div>
              <button
                onClick={resetToDefault}
                className="p-1.5 hover:bg-accent rounded-sm transition-colors"
                title="Reset to default"
              >
                <RotateCcw className="w-3.5 h-3.5 text-muted-foreground" />
              </button>
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* UI Density */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <SettingsCard
          title="UI Density"
          description="Choose how compact the interface should be"
        >
          <div className="grid grid-cols-2 gap-2">
            {densityOptions.map((option) => (
              <motion.button
                key={option.id}
                onClick={() => setUiDensity(option.id as "compact" | "comfortable")}
                className={`p-3 rounded-sm border transition-all ${
                  uiDensity === option.id
                    ? "border-primary bg-primary/10"
                    : "border-border/50 hover:border-primary/30"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <option.icon className={`w-5 h-5 mx-auto mb-1.5 ${
                  uiDensity === option.id ? "text-primary" : "text-muted-foreground"
                }`} />
                <p className={`text-xs font-medium ${
                  uiDensity === option.id ? "text-foreground" : "text-muted-foreground"
                }`}>
                  {option.label}
                </p>
              </motion.button>
            ))}
          </div>
        </SettingsCard>
      </motion.div>

      {/* Effects */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <SettingsCard
          title="Effects"
          description="Toggle visual effects and animations"
          icon={<Sparkles className="w-4 h-4 text-primary" />}
        >
          <SettingsRow
            label="Animations"
            description="Enable smooth transitions and animations"
          >
            <ToggleSwitch
              checked={animationsEnabled}
              onCheckedChange={setAnimationsEnabled}
            />
          </SettingsRow>
          <SettingsRow
            label="Glow Effects"
            description="Enable glow effects on interactive elements"
          >
            <ToggleSwitch
              checked={glowEffects}
              onCheckedChange={setGlowEffects}
            />
          </SettingsRow>
        </SettingsCard>
      </motion.div>

      {/* Preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <SettingsCard
          title="Live Preview"
          description="See how your theme looks"
          icon={<Eye className="w-4 h-4 text-primary" />}
        >
          <div className="p-3 rounded-sm bg-background border border-border/50 space-y-3">
            {/* Header Preview */}
            <div className="flex items-center gap-2 p-2 bg-card border border-border/30 rounded-sm">
              <div 
                className="w-6 h-6 rounded-sm flex items-center justify-center"
                style={{ backgroundColor: previewColor }}
              >
                <span className="text-[8px] font-bold text-white">TS</span>
              </div>
              <span className="text-xs font-medium text-foreground">TeleStream</span>
              <div className="ml-auto flex gap-1">
                <div className="w-5 h-5 rounded-sm bg-muted" />
                <div className="w-5 h-5 rounded-sm bg-muted" />
              </div>
            </div>

            {/* Card Preview */}
            <div className="p-2 bg-card border border-border/30 rounded-sm">
              <div className="flex items-center gap-2 mb-2">
                <div 
                  className="w-8 h-8 rounded-sm flex items-center justify-center opacity-20"
                  style={{ backgroundColor: previewColor }}
                />
                <div className="flex-1">
                  <div className="h-2 w-24 bg-muted rounded-sm mb-1" />
                  <div className="h-1.5 w-16 bg-muted/50 rounded-sm" />
                </div>
              </div>
              <div className="flex gap-2">
                <button 
                  className="flex-1 py-1.5 text-[10px] rounded-sm text-white font-medium"
                  style={{ backgroundColor: previewColor }}
                >
                  Primary
                </button>
                <button 
                  className="flex-1 py-1.5 text-[10px] rounded-sm border font-medium"
                  style={{ borderColor: previewColor, color: previewColor }}
                >
                  Outline
                </button>
                <button className="flex-1 py-1.5 text-[10px] rounded-sm bg-muted text-muted-foreground font-medium">
                  Ghost
                </button>
              </div>
            </div>

            {/* Tags Preview */}
            <div className="flex flex-wrap gap-1">
              {["Active", "Pending", "Featured"].map((tag) => (
                <span
                  key={tag}
                  className="px-1.5 py-0.5 text-[10px] rounded-sm"
                  style={{ 
                    backgroundColor: `hsl(${currentHue}, ${saturation}%, ${lightness}%, 0.1)`,
                    color: previewColor
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Save Button */}
      <motion.div
        className="flex gap-2 justify-end pt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25 }}
      >
        <GlowButton variant="outline" onClick={resetToDefault}>
          <RotateCcw className="w-4 h-4" />
          Reset
        </GlowButton>
        <GlowButton>
          <Save className="w-4 h-4" />
          Save Theme
        </GlowButton>
      </motion.div>
    </div>
  )
}
