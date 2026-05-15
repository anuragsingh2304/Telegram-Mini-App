"use client"

import { useEffect, useState } from "react"
import { HlsPlayer } from "@/components/hls-player"
import { Download, AlertCircle, ArrowLeft, ExternalLink, Film, Clock, HardDrive } from "lucide-react"

// Replace with your actual Monetag site ID from your Monetag dashboard
const MONETAG_SITE_KEY = "YOUR_MONETAG_SITE_KEY"

// ── Types ─────────────────────────────────────────────────────────────────────
interface RelatedVideo {
  id: string
  title: string
  poster: string | null
  quality: string | null
  duration: string | null
  size: string | null
}

interface VideoSession {
  id: string
  stream_url: string
  download_url: string | null
  title: string
  poster: string | null
  size: string | null
  duration: string | null
  quality: string | null
  all_stream_urls: Record<string, string>
  channel_url: string | null
  related: RelatedVideo[]
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function pickBestQuality(map: Record<string, string>): string {
  for (const q of ["1080p", "720p", "480p", "360p", "240p"]) {
    if (map[q]) return q
  }
  return Object.keys(map)[0] ?? ""
}

function injectMonetag(key: string) {
  // Monetag atOptions config must be set before the invoke script
  const cfgScript = document.createElement("script")
  cfgScript.type = "text/javascript"
  const cfg = [
    "var atOptions = {",
    "  'key': '" + key + "',",
    "  'format': 'iframe',",
    "  'height': 90,",
    "  'width': 728,",
    "  'params': {}",
    "};",
  ].join("\n")
  cfgScript.text = cfg
  document.head.appendChild(cfgScript)

  const invokeScript = document.createElement("script")
  invokeScript.type = "text/javascript"
  invokeScript.src = "//www.topcreativeformat.com/" + key + "/invoke.js"
  invokeScript.async = true
  document.head.appendChild(invokeScript)
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function WatchSkeleton() {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col">
      <div className="w-full aspect-video bg-[#1a1a2e] animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-[#1a1a2e] rounded-lg animate-pulse w-3/4" />
        <div className="h-3 bg-[#1a1a2e] rounded-lg animate-pulse w-1/3" />
        <div className="flex gap-2 mt-2">
          <div className="h-6 w-16 bg-[#1a1a2e] rounded-full animate-pulse" />
          <div className="h-6 w-12 bg-[#1a1a2e] rounded-full animate-pulse" />
        </div>
        <div className="h-11 bg-[#1a1a2e] rounded-xl animate-pulse mt-4" />
        <div className="h-11 bg-[#1a1a2e] rounded-xl animate-pulse" />
      </div>
    </div>
  )
}

// ── Error ─────────────────────────────────────────────────────────────────────
function WatchError({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 text-red-400" />
      </div>
      <div>
        <h2 className="text-white font-semibold text-base mb-1">Video Unavailable</h2>
        <p className="text-white/40 text-sm leading-relaxed max-w-xs">{message}</p>
      </div>
      <button
        onClick={() => window.Telegram?.WebApp?.close?.()}
        className="flex items-center gap-2 text-sm text-violet-400 px-4 py-2 rounded-lg border border-violet-500/30"
      >
        <ArrowLeft className="w-4 h-4" />
        Close
      </button>
    </div>
  )
}

// ── Related video card ────────────────────────────────────────────────────────
function RelatedCard({ video, onPlay }: { video: RelatedVideo; onPlay: (id: string) => void }) {
  return (
    <button onClick={() => onPlay(video.id)} className="flex gap-3 w-full text-left group">
      <div className="relative flex-shrink-0 w-28 aspect-video rounded-lg overflow-hidden bg-[#1a1a2e]">
        {video.poster
          ? <img src={video.poster} alt={video.title} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center">
              <Film className="w-5 h-5 text-white/20" />
            </div>
        }
        {video.duration && (
          <span className="absolute bottom-1 right-1 text-[9px] bg-black/70 text-white px-1 rounded">
            {video.duration}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0 py-0.5">
        <p className="text-white/90 text-xs font-medium leading-snug line-clamp-2 group-hover:text-violet-300 transition-colors">
          {video.title}
        </p>
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {video.quality && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300">
              {video.quality}
            </span>
          )}
          {video.size && (
            <span className="text-[10px] text-white/30">{video.size}</span>
          )}
        </div>
      </div>
    </button>
  )
}

// ── Main watch page ───────────────────────────────────────────────────────────
export default function WatchStreamPage() {
  const [session, setSession] = useState<VideoSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const [activeQ, setActiveQ] = useState("")

  // Resolve session ID from all possible sources
  function resolveSessionId(): string | null {
    const tg = window.Telegram?.WebApp
    if (tg?.initDataUnsafe?.start_param) return tg.initDataUnsafe.start_param
    const search = new URLSearchParams(window.location.search)
    const fromSearch = search.get("startapp") ?? search.get("id")
    if (fromSearch) return fromSearch
    const hash = window.location.hash.replace(/^#/, "")
    const fromHash = new URLSearchParams(hash).get("startapp") ?? new URLSearchParams(hash).get("id")
    if (fromHash) return fromHash
    return null
  }

  function loadSession(sessionId: string) {
    if (!/^[A-Za-z0-9_-]{6,16}$/.test(sessionId)) {
      setError("No valid video ID found. Send a Terabox link to the bot and tap Watch.")
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    fetch("/api/video?id=" + encodeURIComponent(sessionId))
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || json.error) throw new Error(json.error ?? "Video unavailable or link expired.")
        const s = json as VideoSession
        setSession(s)
        const hasMap = s.all_stream_urls && Object.keys(s.all_stream_urls).length > 0
        setActiveQ(hasMap ? pickBestQuality(s.all_stream_urls) : (s.quality ?? ""))
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    // Init Telegram Mini App
    const tg = window.Telegram?.WebApp
    if (tg) {
      tg.ready()
      tg.expand()
    }

    // Inject Monetag ad immediately on mini app open
    if (MONETAG_SITE_KEY && MONETAG_SITE_KEY !== "YOUR_MONETAG_SITE_KEY") {
      injectMonetag(MONETAG_SITE_KEY)
    }

    // Load video session
    const id = resolveSessionId()
    if (!id) {
      setError("No valid video ID found. Send a Terabox link to the bot and tap Watch.")
      setLoading(false)
      return
    }
    loadSession(id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return <WatchSkeleton />
  if (error || !session) return <WatchError message={error ?? "Video unavailable or link expired."} />

  const hasQualityMap = session.all_stream_urls && Object.keys(session.all_stream_urls).length > 1
  const activeSrc = hasQualityMap
    ? (session.all_stream_urls[activeQ] ?? session.stream_url)
    : session.stream_url

  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col overflow-x-hidden">

      {/* Player — sticky so it stays visible while scrolling */}
      <div className="w-full sticky top-0 z-10">
        <HlsPlayer
          src={activeSrc}
          title={session.title}
          poster={session.poster ?? undefined}
          qualityMap={session.all_stream_urls ?? {}}
          defaultQuality={activeQ}
          onQualityChange={(q) => setActiveQ(q)}
        />
      </div>

      {/* Info */}
      <div className="px-4 pt-4 space-y-4">
        <h1 className="text-white text-sm font-semibold leading-snug break-words">
          {session.title}
        </h1>

        {/* Meta badges */}
        <div className="flex flex-wrap items-center gap-2">
          {activeQ && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-medium border border-violet-500/30">
              {activeQ}
            </span>
          )}
          {session.duration && (
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
              <Clock className="w-3 h-3" />{session.duration}
            </span>
          )}
          {session.size && (
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
              <HardDrive className="w-3 h-3" />{session.size}
            </span>
          )}
        </div>

        {/* Quality pills */}
        {hasQualityMap && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] text-white/30 uppercase tracking-widest">Quality</span>
            {Object.keys(session.all_stream_urls)
              .sort((a, b) => parseInt(a) - parseInt(b))
              .map((q) => (
                <button
                  key={q}
                  onClick={() => setActiveQ(q)}
                  className={
                    "text-xs px-3 py-1 rounded-full border transition-colors " +
                    (activeQ === q
                      ? "bg-violet-600 border-violet-500 text-white"
                      : "border-white/10 text-white/50 hover:border-white/30")
                  }
                >
                  {q}
                </button>
              ))}
          </div>
        )}

        {/* Action buttons */}
        <div className="space-y-2.5 pb-4">
          {session.download_url && (
            <a
              href={session.download_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-violet-600 active:bg-violet-700 text-white text-sm font-medium shadow-lg shadow-violet-900/30 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
            </a>
          )}
          {session.channel_url && (
            <a
              href={session.channel_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white/70 text-sm font-medium transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              Open in Terabox
            </a>
          )}
        </div>
      </div>

      {/* Related videos */}
      {session.related && session.related.length > 0 && (
        <div className="px-4 pb-8">
          <div className="h-px bg-white/5 mb-4" />
          <h2 className="text-white/50 text-xs uppercase tracking-widest mb-3">Recent Videos</h2>
          <div className="space-y-4">
            {session.related.map((v) => (
              <RelatedCard key={v.id} video={v} onPlay={loadSession} />
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
