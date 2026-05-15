"use client"

// AdGate — shown IMMEDIATELY on page open, before SDK is ready.
// User sees the consent UI right away. "Watch Ad" button activates
// once the SDK has loaded (sdkReady=true). Tapping it fires the ad
// with a proper user gesture and then resolves the content gate.

import { Tv2, ShieldCheck, Zap } from "lucide-react"

interface AdGateProps {
  sdkReady: boolean
  pageType: "watch" | "download"
  onAdDone: () => Promise<void>
}

export function AdGate({ sdkReady, pageType, onAdDone }: AdGateProps) {
  const isWatch = pageType === "watch"

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0d1a] flex flex-col items-center justify-center px-6">

      {/* Icon */}
      <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-5">
        <Tv2 className="w-7 h-7 text-violet-400" />
      </div>

      {/* Heading */}
      <h1 className="text-white text-lg font-bold text-center text-balance leading-snug mb-2">
        Support Us With One Short Ad
      </h1>
      <p className="text-white/40 text-xs text-center text-balance leading-relaxed mb-7 max-w-xs">
        {isWatch
          ? "This video is free. Watch one quick ad to help us keep the service running — it takes less than 15 seconds."
          : "Your download is ready. Watch one quick ad to support us — it takes less than 15 seconds."}
      </p>

      {/* Feature pills */}
      <div className="flex flex-col gap-2 w-full max-w-xs mb-8">
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          <Zap className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span className="text-white/70 text-xs">Only one ad per {isWatch ? "video" : "download"}</span>
        </div>
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          <ShieldCheck className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span className="text-white/70 text-xs">No subscriptions, completely free</span>
        </div>
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06]">
          <Tv2 className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span className="text-white/70 text-xs">Ad earnings keep this bot alive</span>
        </div>
      </div>

      {/* CTA button */}
      <button
        disabled={!sdkReady}
        onClick={onAdDone}
        className={[
          "w-full max-w-xs h-12 rounded-xl font-semibold text-sm transition-all",
          sdkReady
            ? "bg-violet-600 active:bg-violet-700 text-white shadow-lg shadow-violet-900/40"
            : "bg-white/5 text-white/30 border border-white/10 cursor-not-allowed",
        ].join(" ")}
      >
        {sdkReady ? "Watch Ad & Continue" : "Preparing Ad\u2026"}
      </button>

      {/* Subtle note */}
      <p className="mt-4 text-[10px] text-white/20 text-center">
        Ad loads immediately after you tap
      </p>
    </div>
  )
}
