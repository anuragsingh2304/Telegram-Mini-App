"use client"

import { useState } from "react"
import { Play, Tv2, Shield, Zap } from "lucide-react"
import type { MonetagConfig } from "@/hooks/use-ads"

interface AdGateProps {
  cfg: MonetagConfig
  sdkReady: boolean
  pageType: "watch" | "download"
  onAdDone: () => Promise<void>
}

export function AdGate({ cfg, sdkReady, pageType, onAdDone }: AdGateProps) {
  const [watching, setWatching] = useState(false)
  const [label,    setLabel]    = useState("")

  const isVideo    = pageType === "watch"
  const actionWord = isVideo ? "video" : "file"

  async function handleWatchAd() {
    if (watching || !sdkReady) return
    setWatching(true)
    setLabel("Loading ad...")
    try {
      await onAdDone()
    } catch {
      // onAdDone already handles errors internally
    }
  }

  function handleSkip() {
    // Unlock content immediately — skip option always available
    onAdDone()
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0d1a] flex flex-col items-center justify-center px-6">

      {/* Icon */}
      <div className="w-20 h-20 rounded-2xl bg-violet-600/15 border border-violet-500/25 flex items-center justify-center mb-7 shadow-lg shadow-violet-900/20">
        <Tv2 className="w-9 h-9 text-violet-400" />
      </div>

      {/* Heading */}
      <h1 className="text-white text-xl font-bold text-center leading-tight mb-2">
        Support Us With One Ad
      </h1>
      <p className="text-white/45 text-sm text-center leading-relaxed max-w-[280px] mb-8">
        {isVideo
          ? "Watch one short ad to unlock your video. This is how we keep the service free for everyone."
          : "Watch one short ad to unlock your download. This helps us keep the service free."}
      </p>

      {/* Feature pills */}
      <div className="flex flex-col gap-2.5 w-full max-w-[280px] mb-9">
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/4 border border-white/6">
          <Zap className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span className="text-white/70 text-xs">Only 1 ad per {actionWord}</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/4 border border-white/6">
          <Shield className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span className="text-white/70 text-xs">Your support keeps this service free</span>
        </div>
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-white/4 border border-white/6">
          <Play className="w-4 h-4 text-violet-400 flex-shrink-0 fill-violet-400" />
          <span className="text-white/70 text-xs">
            {isVideo ? "Video" : "Download"} unlocks immediately after
          </span>
        </div>
      </div>

      {/* Watch Ad button */}
      <button
        onClick={handleWatchAd}
        disabled={watching || !sdkReady}
        className={`
          w-full max-w-[280px] flex items-center justify-center gap-2.5
          py-4 rounded-2xl text-white text-base font-bold
          transition-all shadow-lg shadow-violet-900/40
          ${watching || !sdkReady
            ? "bg-violet-700/50 cursor-not-allowed"
            : "bg-violet-600 active:bg-violet-700 active:scale-[0.98]"}
        `}
      >
        {watching ? (
          <>
            {/* Spinner */}
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            {label || "Loading..."}
          </>
        ) : !sdkReady ? (
          <>
            <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Preparing Ad...
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-white" />
            Watch Ad &amp; Continue
          </>
        )}
      </button>

      {/* Skip link — always available, smaller, less prominent */}
      <button
        onClick={handleSkip}
        disabled={watching}
        className="mt-4 text-xs text-white/20 hover:text-white/40 transition-colors py-2 px-4 disabled:opacity-0"
      >
        Skip
      </button>

      {/* Zone ID watermark for debugging — only shown in dev */}
      {process.env.NODE_ENV === "development" && (
        <p className="absolute bottom-4 text-[9px] text-white/10 font-mono">zone: {cfg.zone_id}</p>
      )}
    </div>
  )
}
