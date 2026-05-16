"use client"

import { useCallback, useEffect, useRef, useState } from "react"

// ── Types ────────────────────────────────────────────────────────────────────

export interface MonetagConfig {
  zone_id: string
  rewarded_interstitial: boolean
  rewarded_popup: boolean
  in_app_interstitial: boolean
}

export interface AdsgramConfig {
  block_id_reward:       string | null
  block_id_interstitial: string | null
  block_id_task:         string | null
}

type ActiveProvider = { type: "monetag"; cfg: MonetagConfig }
                    | { type: "adsgram"; blockId: string; format: "reward" | "interstitial" | "task" }
                    | null

// ── Monetag helpers ───────────────────────────────────────────────────────────

function injectMonetagSdk(zoneId: string): Promise<void> {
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

function waitForMonetag(zoneId: string): Promise<boolean> {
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

// ── AdsGram helpers ──────────────────────────────────────────────────────────

function injectAdsgramSdk(): Promise<void> {
  return new Promise((resolve) => {
    if (document.getElementById("adsgram-sdk")) { resolve(); return }
    const s = document.createElement("script")
    s.id  = "adsgram-sdk"
    s.src = "https://sad.adsgram.ai/js/sad.min.js"
    s.onload  = () => resolve()
    s.onerror = () => resolve()
    document.head.appendChild(s)
  })
}

function waitForAdsgram(): Promise<boolean> {
  return new Promise((resolve) => {
    const end = Date.now() + 8000
    ;(function poll() {
      if (typeof (window as Record<string, unknown>)["Adsgram"] === "object") {
        resolve(true); return
      }
      if (Date.now() >= end) { resolve(false); return }
      setTimeout(poll, 80)
    })()
  })
}

// Pick the best available AdsGram format: reward first (priority), then interstitial, then task
// Returns { blockId, format } to know which format to use when showing ad
// Only enabled formats with block IDs will be returned from API
function pickAdsgramFormat(cfg: AdsgramConfig): { blockId: string; format: "reward" | "interstitial" | "task" } | null {
  if (cfg.block_id_reward)       return { blockId: cfg.block_id_reward,       format: "reward" }
  if (cfg.block_id_interstitial) return { blockId: cfg.block_id_interstitial, format: "interstitial" }
  if (cfg.block_id_task)         return { blockId: cfg.block_id_task,         format: "task" }
  return null
}

// ── Hook ─────────────────────────────────────────────────────────────────────

export function useAds(): {
  adsChecked: boolean // true = API resolved
  showGate:   boolean // true = show consent popup
  sdkReady:   boolean // true = SDK ready, button active
  adReady:    boolean // true = ad done or no ads — show content
  fireAd:     () => Promise<void>
} {
  const [adsChecked, setAdsChecked] = useState(false)
  const [showGate,   setShowGate]   = useState(false)
  const [sdkReady,   setSdkReady]   = useState(false)
  const [adReady,    setAdReady]    = useState(false)
  const [provider,   setProvider]   = useState<ActiveProvider>(null)
  const prepared = useRef(false)

  const bypass = () => {
    setAdsChecked(true)
    setAdReady(true)
  }

  useEffect(() => {
    if (prepared.current) return
    prepared.current = true

    async function prepare() {
      try {
        const res = await fetch("/api/ads/settings", { cache: "no-store" })
        if (!res.ok) { bypass(); return }

        const json = await res.json()
        const monetag = json.monetag as MonetagConfig | null
        const adsgram  = json.adsgram  as AdsgramConfig  | null

        // ── Try Monetag first ─────────────────────────────────────────────
        if (monetag?.zone_id) {
          const hasFormat = monetag.rewarded_interstitial ||
                            monetag.rewarded_popup ||
                            monetag.in_app_interstitial
          if (hasFormat) {
            setProvider({ type: "monetag", cfg: monetag })
            setShowGate(true)
            setAdsChecked(true)
            await injectMonetagSdk(monetag.zone_id)
            const ready = await waitForMonetag(monetag.zone_id)
            setSdkReady(ready)
            if (!ready) { setShowGate(false); setAdReady(true) }
            return
          }
        }

        // ── Fallback: AdsGram ─────────────────────────────────────────────
        if (adsgram) {
          const picked = pickAdsgramFormat(adsgram)
          if (picked) {
            setProvider({ type: "adsgram", blockId: picked.blockId, format: picked.format })
            setShowGate(true)
            setAdsChecked(true)
            await injectAdsgramSdk()
            const ready = await waitForAdsgram()
            setSdkReady(ready)
            if (!ready) { setShowGate(false); setAdReady(true) }
            return
          }
        }

        // No ads configured
        bypass()

      } catch {
        bypass()
      }
    }

    prepare()
  }, [])

  // fireAd must be called from onClick (user gesture required by both providers)
  const fireAd = useCallback(async () => {
    if (!provider) { setAdReady(true); return }

    try {
      if (provider.type === "monetag") {
        const { cfg } = provider
        const show = (window as Record<string, unknown>)[`show_${cfg.zone_id}`] as
          ((arg?: unknown) => Promise<void>) | undefined

        if (typeof show !== "function") { setAdReady(true); setShowGate(false); return }

        if (cfg.rewarded_interstitial) {
          await show()
        } else if (cfg.rewarded_popup) {
          await show("pop")
        } else if (cfg.in_app_interstitial) {
          show({
            type: "inApp",
            inAppSettings: { frequency: 1, capping: 0.1, interval: 30, timeout: 0, everyPage: false }
          })
        }

      } else if (provider.type === "adsgram") {
        const { blockId } = provider
        
        const Adsgram = (window as Record<string, unknown>)["Adsgram"] as
          { init: (opts: { blockId: string }) => { show: () => Promise<unknown> } } | undefined

        if (!Adsgram?.init) { setAdReady(true); setShowGate(false); return }

        // Initialize with the specific blockId for this format
        const controller = Adsgram.init({ blockId })
        await controller.show()
      }
    } catch {
      // User closed ad or error — still unlock content
    } finally {
      setShowGate(false)
      setAdReady(true)
      // Record impression via server route — sendBeacon survives page navigation
      const sent = navigator.sendBeacon
        ? navigator.sendBeacon("/api/ads/impression", new Blob(["{}"], { type: "application/json" }))
        : false
      if (!sent) {
        fetch("/api/ads/impression", { method: "POST", keepalive: true }).catch(() => {})
      }
    }
  }, [provider])

  return { adsChecked, showGate, sdkReady, adReady, fireAd }
}
