"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import { SettingsCard, SettingsField, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import { GlowButton } from "@/components/glow-button"
import { mockAdsProviders } from "@/lib/mock-data"
import {
  Save,
  CheckCircle,
  XCircle,
  ExternalLink,
  AlertCircle
} from "lucide-react"

export default function AdsSettingsPage() {
  const [providers, setProviders] = useState(mockAdsProviders)

  const updateProvider = (id: string, updates: Partial<typeof providers[0]>) => {
    setProviders(prev =>
      prev.map(p => (p.id === id ? { ...p, ...updates } : p))
    )
  }

  return (
    <div className="p-2 space-y-3">
      {/* Info Banner */}
      <motion.div
        className="p-2 rounded-sm bg-primary/10 border border-primary/30 flex items-start gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <AlertCircle className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-medium text-foreground">Configure Ad Networks</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            Enable and configure ad providers to monetize your videos. Rewarded ads unlock content for users.
          </p>
        </div>
      </motion.div>

      {/* Ad Providers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {providers.map((provider, index) => (
          <motion.div
            key={provider.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <SettingsCard
              title={provider.name}
              icon={
                <span className="text-lg">{provider.logo}</span>
              }
              className="h-full"
            >
              {/* Status Badge */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5">
                  {provider.status === "active" ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                      <span className="text-[10px] text-green-500 font-medium">Active</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className="text-[10px] text-muted-foreground font-medium">Inactive</span>
                    </>
                  )}
                </div>
                <a
                  href="#"
                  className="text-[10px] text-primary flex items-center gap-0.5 hover:underline"
                >
                  Documentation
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              {/* Toggles */}
              <div className="space-y-1 mb-3">
                <SettingsRow label="Enable Provider">
                  <ToggleSwitch
                    checked={provider.enabled}
                    onCheckedChange={(checked) =>
                      updateProvider(provider.id, { enabled: checked })
                    }
                    size="sm"
                  />
                </SettingsRow>
                <SettingsRow label="Rewarded Ads">
                  <ToggleSwitch
                    checked={provider.rewarded}
                    onCheckedChange={(checked) =>
                      updateProvider(provider.id, { rewarded: checked })
                    }
                    size="sm"
                    disabled={!provider.enabled}
                  />
                </SettingsRow>
                <SettingsRow label="Interstitial Ads">
                  <ToggleSwitch
                    checked={provider.interstitial}
                    onCheckedChange={(checked) =>
                      updateProvider(provider.id, { interstitial: checked })
                    }
                    size="sm"
                    disabled={!provider.enabled}
                  />
                </SettingsRow>
              </div>

              {/* Input Fields */}
              <div className="space-y-2">
                <SettingsField label="Publisher ID">
                  <input
                    type="text"
                    value={provider.publisherId}
                    onChange={(e) =>
                      updateProvider(provider.id, { publisherId: e.target.value })
                    }
                    placeholder="Enter publisher ID"
                    disabled={!provider.enabled}
                    className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                  />
                </SettingsField>

                <SettingsField label="Zone ID">
                  <input
                    type="text"
                    value={provider.zoneId}
                    onChange={(e) =>
                      updateProvider(provider.id, { zoneId: e.target.value })
                    }
                    placeholder="Enter zone ID"
                    disabled={!provider.enabled}
                    className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                  />
                </SettingsField>

                <SettingsField label="Script URL">
                  <input
                    type="url"
                    value={provider.scriptUrl}
                    onChange={(e) =>
                      updateProvider(provider.id, { scriptUrl: e.target.value })
                    }
                    placeholder="https://..."
                    disabled={!provider.enabled}
                    className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                  />
                </SettingsField>
              </div>
            </SettingsCard>
          </motion.div>
        ))}
      </div>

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
