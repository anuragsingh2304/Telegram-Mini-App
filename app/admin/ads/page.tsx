"use client"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { SettingsCard, SettingsField, SettingsRow } from "@/components/settings-card"
import { ToggleSwitch } from "@/components/toggle-switch"
import { GlowButton } from "@/components/glow-button"
import { createClient } from "@/lib/supabase/client"
import {
  Save,
  CheckCircle,
  XCircle,
  ExternalLink,
  AlertCircle,
  Loader2,
  RefreshCw
} from "lucide-react"

const AD_PROVIDERS = [
  { key: "adsgram",  name: "AdsGram",  logo: "📣", docs: "https://adsgram.ai" },
  { key: "onclicka", name: "OnClickA", logo: "🖱️", docs: "https://onclicka.com" },
  { key: "monetag",  name: "Monetag",  logo: "💰", docs: "https://monetag.com" },
  { key: "richads",  name: "RichAds",  logo: "📊", docs: "https://richads.com" },
]

interface AdProvider {
  id?: string
  provider: string
  is_enabled: boolean
  is_rewarded: boolean
  is_interstitial: boolean
  publisher_id: string
  zone_id: string
  script_url: string
  // Monetag-specific
  monetag_zone_id: string
  monetag_rewarded_interstitial: boolean
  monetag_rewarded_popup: boolean
  monetag_in_app_interstitial: boolean
  // AdsGram-specific (separate blockId per format + toggles)
  adsgram_block_id_reward: string
  adsgram_block_id_interstitial: string
  adsgram_block_id_task: string
  adsgram_reward_enabled: boolean
  adsgram_interstitial_enabled: boolean
  adsgram_task_enabled: boolean
}

const defaultProvider = (provider: string): AdProvider => ({
  provider,
  is_enabled: false,
  is_rewarded: false,
  is_interstitial: false,
  publisher_id: "",
  zone_id: "",
  script_url: "",
  monetag_zone_id: "",
  monetag_rewarded_interstitial: false,
  monetag_rewarded_popup: false,
  monetag_in_app_interstitial: false,
  adsgram_block_id_reward: "",
  adsgram_block_id_interstitial: "",
  adsgram_block_id_task: "",
  adsgram_reward_enabled: false,
  adsgram_interstitial_enabled: false,
  adsgram_task_enabled: false,
})

export default function AdsSettingsPage() {
  const [providers, setProviders] = useState<AdProvider[]>(
    AD_PROVIDERS.map((p) => defaultProvider(p.key))
  )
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
      .from("ads_settings")
      .select("*")
      .eq("user_id", user.id)

    if (!error && data && data.length > 0) {
      const merged = AD_PROVIDERS.map((p) => {
        const found = data.find((d) => d.provider === p.key)
        return found ? { ...found } : defaultProvider(p.key)
      })
      setProviders(merged)
    }
    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchSettings() }, [fetchSettings])

  const updateProvider = (key: string, updates: Partial<AdProvider>) => {
    setProviders((prev) =>
      prev.map((p) => (p.provider === key ? { ...p, ...updates } : p))
    )
  }

  const handleSave = async () => {
    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setSaving(false); return }

    for (const p of providers) {
      const payload = {
        provider: p.provider,
        is_enabled: p.is_enabled,
        is_rewarded: p.is_rewarded,
        is_interstitial: p.is_interstitial,
        publisher_id: p.publisher_id,
        zone_id: p.zone_id,
        script_url: p.script_url,
        monetag_zone_id: p.monetag_zone_id,
        monetag_rewarded_interstitial: p.monetag_rewarded_interstitial,
        monetag_rewarded_popup: p.monetag_rewarded_popup,
        monetag_in_app_interstitial: p.monetag_in_app_interstitial,
        adsgram_block_id_reward: p.adsgram_block_id_reward,
        adsgram_block_id_interstitial: p.adsgram_block_id_interstitial,
        adsgram_block_id_task: p.adsgram_block_id_task,
        adsgram_reward_enabled: p.adsgram_reward_enabled,
        adsgram_interstitial_enabled: p.adsgram_interstitial_enabled,
        adsgram_task_enabled: p.adsgram_task_enabled,
        user_id: user.id,
      }

      if (p.id) {
        await supabase.from("ads_settings").update(payload).eq("id", p.id)
      } else {
        const { data } = await supabase.from("ads_settings").insert(payload).select().single()
        if (data) updateProvider(p.provider, { id: data.id })
      }
    }
    setSaving(false)
    showToast("success", "Ad settings saved successfully.")
  }

  if (loading) {
    return (
      <div className="p-2 grid grid-cols-1 lg:grid-cols-2 gap-3">
        {AD_PROVIDERS.map((p) => (
          <div key={p.key} className="h-64 bg-card border border-border/50 rounded-sm animate-pulse" />
        ))}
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
        <button onClick={fetchSettings} className="ml-auto p-1 hover:bg-accent rounded-sm">
          <RefreshCw className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </motion.div>

      {/* Ad Provider Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {AD_PROVIDERS.map((meta, index) => {
          const p = providers.find((x) => x.provider === meta.key) ?? defaultProvider(meta.key)
          const isMonetag  = meta.key === "monetag"
          const isAdsgram  = meta.key === "adsgram"
          return (
            <motion.div
              key={meta.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <SettingsCard
                title={meta.name}
                icon={<span className="text-lg leading-none">{meta.logo}</span>}
                className="h-full"
              >
                {/* Status row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    {p.is_enabled ? (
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
                    href={meta.docs}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-primary flex items-center gap-0.5 hover:underline"
                  >
                    Docs <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Enable toggle — always shown */}
                <div className="space-y-1 mb-3">
                  <SettingsRow label="Enable Provider">
                    <ToggleSwitch
                      checked={p.is_enabled}
                      onCheckedChange={(v) => updateProvider(meta.key, { is_enabled: v })}
                      size="sm"
                    />
                  </SettingsRow>
                </div>

                {/* ── Monetag: zone ID + 3 format toggles ──────────────────── */}
                {isMonetag && (
                  <div className="space-y-3">
                    <SettingsField label="Zone ID">
                      <input
                        type="text"
                        value={p.monetag_zone_id}
                        onChange={(e) => updateProvider(meta.key, { monetag_zone_id: e.target.value })}
                        placeholder="e.g. 11001881"
                        disabled={!p.is_enabled}
                        className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50 font-mono"
                      />
                      <p className="text-[10px] text-muted-foreground mt-1">
                        From your Monetag dashboard — same as <span className="text-primary font-mono">data-zone</span> value
                      </p>
                    </SettingsField>

                    <div className="p-2 rounded-sm bg-primary/5 border border-primary/20 space-y-1.5">
                      <p className="text-[10px] text-primary font-semibold uppercase tracking-wide mb-2">Ad Formats</p>

                      <SettingsRow label="Rewarded Interstitial">
                        <ToggleSwitch
                          checked={p.monetag_rewarded_interstitial}
                          onCheckedChange={(v) => updateProvider(meta.key, { monetag_rewarded_interstitial: v })}
                          size="sm"
                          disabled={!p.is_enabled || !p.monetag_zone_id}
                        />
                      </SettingsRow>

                      <SettingsRow label="Rewarded Popup">
                        <ToggleSwitch
                          checked={p.monetag_rewarded_popup}
                          onCheckedChange={(v) => updateProvider(meta.key, { monetag_rewarded_popup: v })}
                          size="sm"
                          disabled={!p.is_enabled || !p.monetag_zone_id}
                        />
                      </SettingsRow>

                      <SettingsRow label="In-App Interstitial">
                        <ToggleSwitch
                          checked={p.monetag_in_app_interstitial}
                          onCheckedChange={(v) => updateProvider(meta.key, { monetag_in_app_interstitial: v })}
                          size="sm"
                          disabled={!p.is_enabled || !p.monetag_zone_id}
                        />
                      </SettingsRow>
                    </div>

                    {/* SDK tag preview */}
                    {p.monetag_zone_id && (
                      <div className="p-2 rounded-sm bg-muted/30 border border-border/30">
                        <p className="text-[10px] text-muted-foreground font-medium mb-1">SDK Tag (auto-injected)</p>
                        <code className="text-[9px] text-primary/70 break-all leading-relaxed">
                          {`<script src="//libtl.com/sdk.js" data-zone="${p.monetag_zone_id}" data-sdk="show_${p.monetag_zone_id}"></script>`}
                        </code>
                      </div>
                    )}
                  </div>
                )}

                {/* ── AdsGram: separate blockId per format with toggles ───── */}
                {isAdsgram && (
                  <div className="space-y-3">
                    <div className="p-2 rounded-sm bg-primary/5 border border-primary/20 space-y-3">
                      <p className="text-[10px] text-primary font-semibold uppercase tracking-wide">Ad Formats</p>

                      {/* Reward */}
                      <div className="space-y-1.5">
                        <SettingsRow label="Reward Ads">
                          <ToggleSwitch
                            checked={p.adsgram_reward_enabled}
                            onCheckedChange={(v) => updateProvider(meta.key, { adsgram_reward_enabled: v })}
                            size="sm"
                            disabled={!p.is_enabled}
                          />
                        </SettingsRow>
                        <input
                          type="text"
                          value={p.adsgram_block_id_reward}
                          onChange={(e) => updateProvider(meta.key, { adsgram_block_id_reward: e.target.value })}
                          placeholder="Reward Block ID (e.g. 4954)"
                          disabled={!p.is_enabled || !p.adsgram_reward_enabled}
                          className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50 font-mono"
                        />
                      </div>

                      {/* Interstitial */}
                      <div className="space-y-1.5">
                        <SettingsRow label="Interstitial Ads">
                          <ToggleSwitch
                            checked={p.adsgram_interstitial_enabled}
                            onCheckedChange={(v) => updateProvider(meta.key, { adsgram_interstitial_enabled: v })}
                            size="sm"
                            disabled={!p.is_enabled}
                          />
                        </SettingsRow>
                        <input
                          type="text"
                          value={p.adsgram_block_id_interstitial}
                          onChange={(e) => updateProvider(meta.key, { adsgram_block_id_interstitial: e.target.value })}
                          placeholder="Interstitial Block ID (e.g. 4955)"
                          disabled={!p.is_enabled || !p.adsgram_interstitial_enabled}
                          className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50 font-mono"
                        />
                      </div>

                      {/* Task */}
                      <div className="space-y-1.5">
                        <SettingsRow label="Task Ads">
                          <ToggleSwitch
                            checked={p.adsgram_task_enabled}
                            onCheckedChange={(v) => updateProvider(meta.key, { adsgram_task_enabled: v })}
                            size="sm"
                            disabled={!p.is_enabled}
                          />
                        </SettingsRow>
                        <input
                          type="text"
                          value={p.adsgram_block_id_task}
                          onChange={(e) => updateProvider(meta.key, { adsgram_block_id_task: e.target.value })}
                          placeholder="Task Block ID (e.g. 4956)"
                          disabled={!p.is_enabled || !p.adsgram_task_enabled}
                          className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50 font-mono"
                        />
                        <p className="text-[9px] text-muted-foreground">Native ad - user subscribes to channel or opens mini app</p>
                      </div>
                    </div>

                    <div className="p-2 rounded-sm bg-muted/20 border border-border/30">
                      <p className="text-[10px] text-muted-foreground">
                        Get Block IDs from{" "}
                        <a href="https://partner.adsgram.ai" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                          partner.adsgram.ai
                        </a>
                        . Priority: Reward &rarr; Interstitial &rarr; Task.
                        <br />
                        <span className="text-amber-400/70 font-medium">Fallback:</span> AdsGram ads show when Monetag is disabled.
                      </p>
                    </div>
                  </div>
                )}

                {/* ── Other providers: generic fields ──────────────────────── */}
                {!isMonetag && !isAdsgram && (
                  <div className="space-y-2">
                    <div className="space-y-1 mb-2">
                      <SettingsRow label="Rewarded Ads">
                        <ToggleSwitch
                          checked={p.is_rewarded}
                          onCheckedChange={(v) => updateProvider(meta.key, { is_rewarded: v })}
                          size="sm"
                          disabled={!p.is_enabled}
                        />
                      </SettingsRow>
                      <SettingsRow label="Interstitial Ads">
                        <ToggleSwitch
                          checked={p.is_interstitial}
                          onCheckedChange={(v) => updateProvider(meta.key, { is_interstitial: v })}
                          size="sm"
                          disabled={!p.is_enabled}
                        />
                      </SettingsRow>
                    </div>
                    <SettingsField label="Publisher ID">
                      <input
                        type="text"
                        value={p.publisher_id}
                        onChange={(e) => updateProvider(meta.key, { publisher_id: e.target.value })}
                        placeholder="Enter publisher ID"
                        disabled={!p.is_enabled}
                        className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                      />
                    </SettingsField>
                    <SettingsField label="Zone ID">
                      <input
                        type="text"
                        value={p.zone_id}
                        onChange={(e) => updateProvider(meta.key, { zone_id: e.target.value })}
                        placeholder="Enter zone ID"
                        disabled={!p.is_enabled}
                        className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                      />
                    </SettingsField>
                    <SettingsField label="Script URL">
                      <input
                        type="url"
                        value={p.script_url}
                        onChange={(e) => updateProvider(meta.key, { script_url: e.target.value })}
                        placeholder="https://..."
                        disabled={!p.is_enabled}
                        className="w-full h-7 px-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                      />
                    </SettingsField>
                  </div>
                )}
              </SettingsCard>            </motion.div>
          )
        })}
      </div>

      <motion.div
        className="flex justify-end pt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        <GlowButton onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Settings"}
        </GlowButton>
      </motion.div>
    </div>
  )
}
