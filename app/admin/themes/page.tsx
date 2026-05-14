"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import { useTheme } from "next-themes"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import { GlowButton } from "@/components/glow-button"
import { mockThemeSettings } from "@/lib/mock-data"
import {
  Moon,
  Sun,
  Palette,
  Maximize2,
  Minimize2,
  Sparkles,
  Save,
  Monitor
} from "lucide-react"

export default function ThemesPage() {
  const { theme, setTheme } = useTheme()
  const [settings, setSettings] = useState(mockThemeSettings)

  const themeOptions = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Monitor },
  ]

  const densityOptions = [
    { id: "compact", label: "Compact", icon: Minimize2 },
    { id: "comfortable", label: "Comfortable", icon: Maximize2 },
  ]

  return (
    <div className="p-2 space-y-3 max-w-2xl mx-auto">
      {/* Theme Mode */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <SettingsCard
          title="Appearance"
          description="Choose your preferred color scheme"
          icon={<Palette className="w-4 h-4 text-primary" />}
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

      {/* Violet Intensity */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <SettingsCard
          title="Violet Intensity"
          description="Adjust the intensity of violet accents"
          icon={<Sparkles className="w-4 h-4 text-primary" />}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-8">0%</span>
              <div className="flex-1 relative">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={settings.violetIntensity}
                  onChange={(e) => setSettings({ ...settings, violetIntensity: parseInt(e.target.value) })}
                  className="w-full h-2 bg-muted rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:violet-glow-sm"
                />
                <div
                  className="absolute top-0 left-0 h-2 bg-primary rounded-full pointer-events-none"
                  style={{ width: `${settings.violetIntensity}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground w-8">100%</span>
            </div>
            <div className="flex justify-center">
              <span className="text-sm font-medium text-primary">{settings.violetIntensity}%</span>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
                <span className="text-[10px] text-muted-foreground">Light</span>
              </div>
              <div className="flex-1 h-8 rounded-sm bg-primary/30 flex items-center justify-center">
                <span className="text-[10px] text-foreground">Medium</span>
              </div>
              <div className="flex-1 h-8 rounded-sm bg-primary flex items-center justify-center">
                <span className="text-[10px] text-primary-foreground">Strong</span>
              </div>
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* UI Density */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <SettingsCard
          title="UI Density"
          description="Choose how compact the interface should be"
        >
          <div className="grid grid-cols-2 gap-2">
            {densityOptions.map((option) => (
              <motion.button
                key={option.id}
                onClick={() => setSettings({ ...settings, uiDensity: option.id as "compact" | "comfortable" })}
                className={`p-3 rounded-sm border transition-all ${
                  settings.uiDensity === option.id
                    ? "border-primary bg-primary/10"
                    : "border-border/50 hover:border-primary/30"
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <option.icon className={`w-5 h-5 mx-auto mb-1.5 ${
                  settings.uiDensity === option.id ? "text-primary" : "text-muted-foreground"
                }`} />
                <p className={`text-xs font-medium ${
                  settings.uiDensity === option.id ? "text-foreground" : "text-muted-foreground"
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
        transition={{ delay: 0.3 }}
      >
        <SettingsCard
          title="Effects"
          description="Toggle visual effects and animations"
        >
          <SettingsRow
            label="Animations"
            description="Enable smooth transitions and animations"
          >
            <ToggleSwitch
              checked={settings.animationsEnabled}
              onCheckedChange={(checked) => setSettings({ ...settings, animationsEnabled: checked })}
            />
          </SettingsRow>
          <SettingsRow
            label="Glow Effects"
            description="Enable violet glow effects on interactive elements"
          >
            <ToggleSwitch
              checked={settings.glowEffects}
              onCheckedChange={(checked) => setSettings({ ...settings, glowEffects: checked })}
            />
          </SettingsRow>
        </SettingsCard>
      </motion.div>

      {/* Preview */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <SettingsCard
          title="Preview"
          description="See how your settings look"
        >
          <div className="p-3 rounded-sm bg-background border border-border/50 space-y-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-sm bg-primary/20 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium text-foreground">Sample Card</p>
                <p className="text-[10px] text-muted-foreground">This is how your content looks</p>
              </div>
            </div>
            <div className="flex gap-2">
              <GlowButton size="sm">Primary</GlowButton>
              <GlowButton variant="outline" size="sm">Outline</GlowButton>
              <GlowButton variant="ghost" size="sm">Ghost</GlowButton>
            </div>
            <div className="flex gap-1">
              <span className="px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm">#tag1</span>
              <span className="px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm">#tag2</span>
              <span className="px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm">#tag3</span>
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Save Button */}
      <motion.div
        className="flex justify-end pt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        <GlowButton>
          <Save className="w-4 h-4" />
          Save Settings
        </GlowButton>
      </motion.div>
    </div>
  )
}
