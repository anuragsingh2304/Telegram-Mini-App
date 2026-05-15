"use client"

// Monetag Telegram Mini App ad hook.
//
// HOW IT WORKS:
// Monetag's rewarded formats require a USER GESTURE to trigger — calling show_ZONE()
// programmatically without a tap does nothing in Telegram WebView (browser security policy).
//
// CORRECT FLOW (per Monetag docs):
// 1. Show our own consent popup (not the ad itself) with "Watch Ad" button
// 2. User taps "Watch Ad" → NOW we have a user gesture
// 3. show_ZONE() fires immediately inside the tap handler → Monetag ad plays
// 4. Promise resolves when user dismisses ad → content unlocks
//
// This hook returns:
//   { adReady, AdGate }
//   - adReady: boolean — true once ad done or ads disabled
//   - AdGate: component — renders the consent popup, nothing when ads off
import { useCallback, useEffect, useRef, useState } from "react"

export interface MonetagConfig {
  zone_id: string
  script_url: string
  rewarded_interstitial: boolean
  rewarded_popup: boolean
  in_app_interstitial: boolean
}

// Inject SDK once per zone
function injectSdk(zoneId: string): Promise<void> {
  return new Promise((resolve) => {
    const tagId = `monetag-sdk-${zoneId}`
    if (document.getElementById(tagId)) { resolve(); return }
    const s = document.createElement("script")
    s.id = tagId
    s.src = "//libtl.com/sdk.js"
    s.setAttribute("data-zone", zoneId)
    s.setAttribute("data-sdk", `show_${zoneId}`)
    s.onload  = () => resolve()
    s.onerror = () => resolve()
    document.head.appendChild(s)
  })
}

// Poll until show_ZONE exists (up to 6s)
function waitForFn(zoneId: string): Promise<boolean> {
  return new Promise((resolve) => {
    const end = Date.now() + 6000
    ;(function poll() {
      if (typeof (window as Record<string, unknown>)[`show_${zoneId}`] === "function") {
        resolve(true); return
      }
      if (Date.now() >= end) { resolve(false); return }
      setTimeout(poll, 80)
    })()
  })
}

export function useAds(): {
  adReady: boolean
  sdkReady: boolean
  cfg: MonetagConfig | null
  fireAd: () => Promise<void>
} {
  const [adReady,  setAdReady]  = useState(false)
  const [sdkReady, setSdkReady] = useState(false)
  const [cfg,      setCfg]      = useState<MonetagConfig | null>(null)
  const prepared = useRef(false)

  useEffect(() => {
    if (prepared.current) return
    prepared.current = true

    async function prepare() {
      try {
        const res = await fetch("/api/ads/settings", { cache: "no-store" })
        if (!res.ok) { setAdReady(true); return }

        const json = await res.json()
        const monetag: MonetagConfig | null = json.monetag

        // No zone or all formats off — skip ad gate
        if (!monetag?.zone_id) { setAdReady(true); return }
        if (!monetag.rewarded_interstitial && !monetag.rewarded_popup && !monetag.in_app_interstitial) {
          setAdReady(true); return
        }

        // Preload the SDK in the background so it's ready when user taps
        await injectSdk(monetag.zone_id)
        const ready = await waitForFn(monetag.zone_id)
        if (!ready) { setAdReady(true); return }

        setCfg(monetag)
        setSdkReady(true)
        // Do NOT set adReady=true here — wait for user to tap "Watch Ad"
      } catch {
        setAdReady(true)
      }
    }

    prepare()
  }, [])

  // Called directly inside a button onClick — user gesture required
  const fireAd = useCallback(async () => {
    if (!cfg) { setAdReady(true); return }

    const show = (window as Record<string, unknown>)[`show_${cfg.zone_id}`] as
      ((arg?: unknown) => Promise<void>) | undefined

    if (typeof show !== "function") { setAdReady(true); return }

    try {
      if (cfg.rewarded_interstitial) {
        await show()
      } else if (cfg.rewarded_popup) {
        await show("pop")
      } else if (cfg.in_app_interstitial) {
        try {
          show({ type: "inApp", inAppSettings: { frequency: 1, capping: 0.1, interval: 30, timeout: 3, everyPage: false } })
        } catch {}
      }
    } catch {
      // Ad dismissed / error — still unlock content
    } finally {
      setAdReady(true)
    }
  }, [cfg])

  return { adReady, sdkReady, cfg, fireAd }
}
