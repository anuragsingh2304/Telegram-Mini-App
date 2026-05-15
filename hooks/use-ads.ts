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
// Returns a Promise that resolves when the script element has loaded.
function injectSdkScript(zoneId: string, scriptUrl: string): Promise<void> {
  return new Promise((resolve) => {
    const existingId = `monetag-sdk-${zoneId}`
    if (document.getElementById(existingId)) {
      // Already injected — resolve immediately
      resolve()
      return
    }

    // Ensure we always have a valid URL (never empty string)
    const src = scriptUrl && scriptUrl.trim() ? scriptUrl.trim() : "//libtl.com/sdk.js"

    const script = document.createElement("script")
    script.id = existingId
    script.src = src
    script.setAttribute("data-zone", zoneId)
    script.setAttribute("data-sdk", `show_${zoneId}`)
    // Do NOT set async=true — we want synchronous execution order so
    // show_* is defined as soon as the script finishes parsing.
    script.onload  = () => resolve()
    script.onerror = () => resolve() // resolve anyway — ads must never block the page
    document.head.appendChild(script)
  })
}

// Poll until show_ZONE is defined (SDK registers it asynchronously after load)
// or until the timeout expires. Resolves either way.
function waitForShowFn(zoneId: string, timeoutMs = 5000): Promise<void> {
  return new Promise((resolve) => {
    const start = Date.now()
    function check() {
      if (typeof (window as any)[`show_${zoneId}`] === "function") {
        resolve()
        return
      }
      if (Date.now() - start >= timeoutMs) {
        resolve() // timed out — give up gracefully
        return
      }
      setTimeout(check, 100)
    }
    check()
  })
}

// Call the correct show function(s) after SDK is ready.
function fireAds(cfg: MonetagConfig) {
  const show = (window as any)[`show_${cfg.zone_id}`]
  if (typeof show !== "function") return

  // Rewarded Interstitial — returns Promise
  if (cfg.rewarded_interstitial) {
    try { show().catch?.(() => {}) } catch {}
  }

  // Rewarded Popup — returns Promise
  if (cfg.rewarded_popup) {
    try { show("pop").catch?.(() => {}) } catch {}
  }

  // In-App Interstitial — does NOT return a Promise
  if (cfg.in_app_interstitial) {
    try {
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
    } catch {}
  }
}

export function useAds() {
  useEffect(() => {
    let cancelled = false

    async function init() {
      try {
        // no-store so we always get the live DB value, not a stale edge cache
        const res = await fetch("/api/ads/settings", { cache: "no-store" })
        if (!res.ok || cancelled) return

        const json = await res.json()
        const cfg: MonetagConfig | null = json.monetag

        // Nothing to do if Monetag is off or zone ID is missing
        if (!cfg || !cfg.zone_id) return
        if (!cfg.rewarded_interstitial && !cfg.rewarded_popup && !cfg.in_app_interstitial) return

        // 1. Inject the SDK <script> tag and wait for it to load
        await injectSdkScript(cfg.zone_id, cfg.script_url)
        if (cancelled) return

        // 2. Poll until show_ZONE is actually defined (SDK inits async after load)
        await waitForShowFn(cfg.zone_id, 5000)
        if (cancelled) return

        // 3. Fire the enabled ad formats
        fireAds(cfg)
      } catch {
        // Silently fail — ads must never crash the page
      }
    }

    init()
    return () => { cancelled = true }
  }, [])
}
