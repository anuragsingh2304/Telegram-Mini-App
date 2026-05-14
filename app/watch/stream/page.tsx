"use client"

import { useEffect, useState } from "react"
import { HlsPlayer } from "@/components/hls-player"
import { Download, AlertCircle, ArrowLeft } from "lucide-react"

// ── Video session shape returned by /api/video ────────────────────────────────
interface VideoSession {
  id: string
  stream_url: string
  download_url: string | null
  title: string
  poster: string | null
  size: string | null
  duration: string | null
  quality: string | null
}

// ── Loading skeleton ──────────────────────────────────────────────────────────
function WatchSkeleton() {
  return (
    <div className="min-h-screen bg-black flex flex-col">
      {/* Video area */}
      <div className="w-full aspect-video bg-neutral-900 animate-pulse" />
      {/* Info area */}
      <div className="p-4 space-y-3">
        <div className="h-4 bg-neutral-800 rounded-md animate-pulse w-3/4" />
        <div className="h-3 bg-neutral-800 rounded-md animate-pulse w-1/3" />
        <div className="h-10 bg-neutral-800 rounded-xl animate-pulse w-full mt-4" />
      </div>
    </div>
  )
}

// ── Error state ───────────────────────────────────────────────────────────────
function WatchError({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-center">
      <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7 text-red-400" />
      </div>
      <h2 className="text-white font-semibold text-base mb-2">Video Unavailable</h2>
      <p className="text-neutral-400 text-sm leading-relaxed max-w-xs">{message}</p>
      <button
        onClick={() => window.Telegram?.WebApp?.close?.()}
        className="mt-6 flex items-center gap-2 text-sm text-violet-400 hover:text-violet-300 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Close
      </button>
    </div>
  )
}

// ── Main watch page ───────────────────────────────────────────────────────────
export default function WatchStreamPage() {
  const [session, setSession]   = useState<VideoSession | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error,   setError]     = useState<string | null>(null)

  useEffect(() => {
    // ── Helper: resolve session ID from all possible sources ─────────────────
    function resolveSessionId(): string | null {
      // Source 1: Telegram WebApp initDataUnsafe (most reliable in Telegram WebView)
      const tg = window.Telegram?.WebApp
      if (tg?.initDataUnsafe?.start_param) {
        return tg.initDataUnsafe.start_param
      }

      // Source 2: URL search params — ?startapp= or ?id= (browser / direct link)
      const search = new URLSearchParams(window.location.search)
      const fromSearch = search.get("startapp") ?? search.get("id")
      if (fromSearch) return fromSearch

      // Source 3: URL hash — Telegram sometimes passes #startapp=ID
      const hash = window.location.hash.replace(/^#/, "")
      const fromHash = new URLSearchParams(hash).get("startapp") ?? new URLSearchParams(hash).get("id")
      if (fromHash) return fromHash

      return null
    }

    // ── 1. Init Telegram Mini App ─────────────────────────────────────────────
    const tg = window.Telegram?.WebApp
    if (tg) {
      tg.ready()
      tg.expand()
    }

    // ── 2. Resolve session ID ─────────────────────────────────────────────────
    let sessionId = resolveSessionId()

    // ── Validate ID format (alphanumeric, 6-16 chars) ─────────────────────────
    if (!sessionId || !/^[A-Za-z0-9_-]{6,16}$/.test(sessionId)) {
      setError("No valid video ID found. Send a Terabox link to the bot and tap Watch.")
      setLoading(false)
      return
    }

    // ── 3. Fetch session data from API ────────────────────────────────────────
    fetch(`/api/video?id=${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || json.error) {
          throw new Error(json.error ?? "Video unavailable or link expired.")
        }
        setSession(json as VideoSession)
      })
      .catch((err: Error) => {
        setError(err.message || "Failed to load video. The link may have expired.")
      })
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <WatchSkeleton />
  if (error || !session) return <WatchError message={error ?? "Video unavailable or link expired."} />

  return (
    <div className="min-h-screen bg-black flex flex-col overflow-hidden">
      {/* ── Player ──────────────────────────────────────────────────────────── */}
      <div className="w-full">
        <HlsPlayer
          src={session.stream_url}
          title={session.title}
          poster={session.poster ?? undefined}
        />
      </div>

      {/* ── Info ────────────────────────────────────────────────────────────── */}
      <div className="flex-1 px-4 pt-4 pb-safe space-y-4">
        {/* Title */}
        <h1 className="text-white text-sm font-semibold leading-snug break-words">
          {session.title}
        </h1>

        {/* Meta badges */}
        {(session.quality || session.duration || session.size) && (
          <div className="flex flex-wrap gap-2">
            {session.quality && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium">
                {session.quality}
              </span>
            )}
            {session.duration && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-neutral-400">
                {session.duration}
              </span>
            )}
            {session.size && (
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-neutral-400">
                {session.size}
              </span>
            )}
          </div>
        )}

        {/* Download button */}
        {session.download_url && (
          <a
            href={session.download_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white text-sm font-medium transition-colors shadow-lg shadow-violet-900/30"
          >
            <Download className="w-4 h-4" />
            Download
          </a>
        )}
      </div>
    </div>
  )
}
