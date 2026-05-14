"use client"

import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { HlsPlayer } from "@/components/hls-player"
import { MiniAppHeader } from "@/components/mini-app-header"
import { Download } from "lucide-react"

// ── Inner component reads search params ──────────────────────────────────────
function StreamPlayer() {
  const params   = useSearchParams()
  const streamUrl  = params.get("url")   ?? ""   // m3u8 URL from Terabox API
  const title      = params.get("title") ?? "Video"
  const downloadUrl = params.get("dl")  ?? ""    // optional direct download link

  if (!streamUrl) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6 text-center">
        <p className="text-sm font-medium text-foreground">No stream URL provided.</p>
        <p className="text-xs text-muted-foreground mt-1">
          Send a Terabox link to the bot and tap the Watch button.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background tg-viewport">
      <MiniAppHeader showBack title={title} />

      <main className="safe-bottom">
        {/* Player — full width, no horizontal padding */}
        <div className="w-full">
          <HlsPlayer src={streamUrl} title={title} />
        </div>

        {/* Info + download */}
        <div className="p-3 space-y-3">
          <h1 className="text-sm font-semibold text-foreground leading-snug break-words">
            {title}
          </h1>

          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-sm bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </a>
          )}
        </div>
      </main>
    </div>
  )
}

// ── Page wrapper — Suspense required for useSearchParams ─────────────────────
export default function StreamPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-xs text-muted-foreground">Loading...</p>
        </div>
      }
    >
      <StreamPlayer />
    </Suspense>
  )
}
