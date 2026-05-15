"use client"

import { useCallback, useEffect, useRef, useState } from "react"

export interface MonetagConfig {
  zone_id: string
  rewarded_interstitial: boolean
  rewarded_popup: boolean
}

// Inject Monetag SDK script once per zone_id
function injectSdk(zoneId: string): Promise<void> {
  return new Promise((resolve) => {
    const tagId = `monetag-sdk-${zoneId}`
    if (document.getElementById(tagId)) { resolve(); return }
    const s = document.createElement("script")
    s.id  = tagId
    s.src = "//libtl.com/sdk.js"
    s.setAttribute("data-zone", zoneId)
    s.setAttribute("data-sdk", `show_${zoneId}`)
    s.onload  = () => resolve()
    s.onerror = () => resolve()
    document.head.appendChild(s)
  })
}

// Poll every 80ms until show_ZONE is defined (up to 8s)
function waitForFn(zoneId: string): Promise<boolean> {
  return new Promise((resolve) => {
    const end = Date.now() + 8000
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
  adsChecked: boolean // true = API resolved (either showing gate or ads bypassed)
  showGate:   boolean // true = show the consent popup
  sdkReady:   boolean // true = SDK loaded, button can be enabled
  adReady:    boolean // true = ad done / no ads configured — show content
  fireAd:     () => Promise<void>
} {
  const [adsChecked, setAdsChecked] = useState(false)
  const [showGate,   setShowGate]   = useState(false)
  const [sdkReady,   setSdkReady]   = useState(false)
  const [adReady,    setAdReady]    = useState(false)
  const [cfg,        setCfg]        = useState<MonetagConfig | null>(null)
  const prepared = useRef(false)

  useEffect(() => {
    if (prepared.current) return
    prepared.current = true

    async function prepare() {
      try {
        console.log("[v0] useAds: fetching /api/ads/settings")
        const res = await fetch("/api/ads/settings", { cache: "no-store" })
        console.log("[v0] useAds: fetch response status", res.status)
        
        if (!res.ok) { 
          console.log("[v0] useAds: response not ok, bypassing ads")
          setAdsChecked(true); setAdReady(true); return 
        }

        const json = await res.json()
        console.log("[v0] useAds: API response", JSON.stringify(json))
        const m = json.monetag as MonetagConfig | null

        // No zone or no formats enabled — bypass the gate
        if (!m?.zone_id) { 
          console.log("[v0] useAds: no zone_id, bypassing ads")
          setAdsChecked(true); setAdReady(true); return 
        }
        if (!m.rewarded_interstitial && !m.rewarded_popup) { 
          console.log("[v0] useAds: no formats enabled, bypassing ads")
          setAdsChecked(true); setAdReady(true); return 
        }

        // ─── SHOW GATE IMMEDIATELY ─────────────────────────────────────────
        console.log("[v0] useAds: ads enabled, showing gate. zone_id:", m.zone_id)
        setCfg(m)
        setShowGate(true)
        setAdsChecked(true) // Gate will show, stop skeleton

        // Load SDK in background — enable the button when ready
        console.log("[v0] useAds: injecting SDK...")
        await injectSdk(m.zone_id)
        console.log("[v0] useAds: SDK injected, waiting for show function...")
        const ready = await waitForFn(m.zone_id)
        console.log("[v0] useAds: SDK ready:", ready)
        setSdkReady(ready)

        // If SDK never loaded just unlock content
        if (!ready) { 
          console.log("[v0] useAds: SDK not ready, unlocking content")
          setShowGate(false); setAdReady(true) 
        }

      } catch (err) {
        console.log("[v0] useAds: error", err)
        setAdsChecked(true)
        setAdReady(true)
      }
    }

    prepare()
  }, [])

  // Must be called directly from an onClick (user gesture required)
  const fireAd = useCallback(async () => {
    if (!cfg) { setAdReady(true); return }

    const show = (window as Record<string, unknown>)[`show_${cfg.zone_id}`] as
      ((arg?: unknown) => Promise<void>) | undefined

    if (typeof show !== "function") { setAdReady(true); setShowGate(false); return }

    try {
      if (cfg.rewarded_interstitial) {
        await show()
      } else if (cfg.rewarded_popup) {
        await show("pop")
      }
    } catch {
      // User closed ad or error — still unlock content
    } finally {
      setShowGate(false)
      setAdReady(true)
    }
  }, [cfg])

  return { adsChecked, showGate, sdkReady, adReady, fireAd }
}
