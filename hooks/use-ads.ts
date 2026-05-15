// Shared hook — fetches Monetag ad config from /api/ads/settings and
// injects the SDK script + fires the correct ad format(s) on mount.
// Used by both /watch and /download mini app pages.

"use client"

import { useEffect } from "react"

interface MonetagConfig {
  zone_id: string
  script_url: string
  rewarded_interstitial: boolean
  rewarded_popup: boolean
  in_app_interstitial: boolean
}

// Inject the Monetag SDK <script> tag once — idempotent.
function injectSdkScript(zoneId: string, scriptUrl: string): Promise<void> {
  return new Promise((resolve) => {
    const existingId = `monetag-sdk-${zoneId}`
    if (document.getElementById(existingId)) {
      resolve()
      return
    }
    const script = document.createElement("script")
    script.id = existingId
    script.src = scriptUrl
    script.setAttribute("data-zone", zoneId)
    script.setAttribute("data-sdk", `show_${zoneId}`)
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => resolve() // resolve anyway so ads don't block the page
    document.head.appendChild(script)
  })
}

// Call the correct show function(s) after SDK loads.
function fireAds(cfg: MonetagConfig) {
  const show = (window as any)[`show_${cfg.zone_id}`]
  if (typeof show !== "function") return

  if (cfg.rewarded_interstitial) {
    show().catch(() => {})
  }

  if (cfg.rewarded_popup) {
    show("pop").catch(() => {})
  }

  if (cfg.in_app_interstitial) {
    show({
      type: "inApp",
      inAppSettings: {
        frequency: 2,
        capping: 0.1,
        interval: 30,
        timeout: 5,
        everyPage: false,
      },
    })
  }
}

export function useAds() {
  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        const res = await fetch("/api/ads/settings")
        if (!res.ok || cancelled) return

        const json = await res.json()
        const cfg: MonetagConfig | null = json.monetag

        if (!cfg || !cfg.zone_id) return
        if (!cfg.rewarded_interstitial && !cfg.rewarded_popup && !cfg.in_app_interstitial) return

        await injectSdkScript(cfg.zone_id, cfg.script_url)
        if (cancelled) return

        // Small delay after script load so show_* fn is defined
        setTimeout(() => {
          if (!cancelled) fireAds(cfg)
        }, 300)
      } catch {
        // Silently fail — ads should never break the page
      }
    }

    init()
    return () => { cancelled = true }
  }, [])
}
