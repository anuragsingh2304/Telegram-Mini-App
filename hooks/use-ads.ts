"use client"

// Shared Monetag ad hook for Telegram Mini App pages.
//
// HOW MONETAG WORKS IN TELEGRAM MINI APPS (per official docs):
// 1. Add <script src="//libtl.com/sdk.js" data-zone="ID" data-sdk="show_ID"> to <head>
// 2. Call show_ID() — returns a Promise that RESOLVES when the ad is dismissed
//    (user closes it after 15s, or clicks CTA). This is the gate before content.
// 3. show_ID("pop") — Rewarded Popup, also returns a Promise
// 4. Never fire multiple formats at once — one ad per page open
//
// This hook returns a Promise<void> so pages can AWAIT it before showing content.
// Ad must complete (or fail/timeout) before the video player / download UI appears.

import { useEffect, useRef, useState } from "react"

export interface MonetagConfig {
  zone_id: string
  script_url: string
  rewarded_interstitial: boolean
  rewarded_popup: boolean
  in_app_interstitial: boolean
}

// ── SDK injection ─────────────────────────────────────────────────────────────
// Injects the Monetag SDK <script> exactly once and resolves when loaded.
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
    s.onerror = () => resolve() // never block the page on ad failure
    document.head.appendChild(s)
  })
}

// Poll until window.show_ZONE is a function (SDK registers it async post-load)
function waitForFn(zoneId: string, ms = 6000): Promise<boolean> {
  return new Promise((resolve) => {
    const end = Date.now() + ms
    ;(function poll() {
      if (typeof (window as Record<string, unknown>)[`show_${zoneId}`] === "function") {
        resolve(true); return
      }
      if (Date.now() >= end) { resolve(false); return }
      setTimeout(poll, 80)
    })()
  })
}

// Fire ONE ad format and return a Promise that resolves when the ad is dismissed.
// Priority: rewarded_interstitial > rewarded_popup > in_app_interstitial
function fireOneAd(cfg: MonetagConfig): Promise<void> {
  const show = (window as Record<string, unknown>)[`show_${cfg.zone_id}`] as
    ((arg?: unknown) => Promise<void>) | undefined

  if (typeof show !== "function") return Promise.resolve()

  // Rewarded Interstitial — PRIMARY for Telegram Mini Apps
  if (cfg.rewarded_interstitial) {
    return show().catch(() => {})
  }

  // Rewarded Popup — secondary
  if (cfg.rewarded_popup) {
    return show("pop").catch(() => {})
  }

  // In-App Interstitial — does NOT return a Promise; fires in background
  if (cfg.in_app_interstitial) {
    try {
      show({
        type: "inApp",
        inAppSettings: { frequency: 1, capping: 0.1, interval: 30, timeout: 3, everyPage: false },
      })
    } catch {}
  }

  return Promise.resolve()
}

// ── Public hook ───────────────────────────────────────────────────────────────
// Returns { adReady: boolean }
// adReady starts false → becomes true once the ad has been shown AND dismissed
// (or if ads are disabled / failed). Pages must wait for adReady before rendering content.
export function useAds(): { adReady: boolean } {
  const [adReady, setAdReady] = useState(false)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    async function run() {
      try {
        const res = await fetch("/api/ads/settings", { cache: "no-store" })
        if (!res.ok) { setAdReady(true); return }

        const json = await res.json()
        const cfg: MonetagConfig | null = json.monetag

        // Ads off or no zone ID — show content immediately
        if (!cfg || !cfg.zone_id) { setAdReady(true); return }
        if (!cfg.rewarded_interstitial && !cfg.rewarded_popup && !cfg.in_app_interstitial) {
          setAdReady(true); return
        }

        // Inject SDK and wait for it to load
        await injectSdk(cfg.zone_id)

        // Wait for show_ZONE to become available
        const ready = await waitForFn(cfg.zone_id, 6000)

        if (!ready) { setAdReady(true); return }

        // Fire the ad and AWAIT its Promise — content only shows after ad dismissal
        await fireOneAd(cfg)
      } catch {
        // Never block content on any ad error
      } finally {
        setAdReady(true)
      }
    }

    run()
  }, [])

  return { adReady }
}
