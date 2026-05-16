"use client"

// Root entry point — Telegram opens this page via BotFather mini app URL (just the domain).
// Reads startapp param and renders the correct content inline.
// No redirects — redirects lose the start_param context in Telegram WebApp.

import { useEffect, useState } from "react"
import { HlsPlayer } from "@/components/hls-player"
import { AlertCircle, ArrowLeft, Film, Clock, HardDrive, ExternalLink, Loader2 } from "lucide-react"
import { useAds } from "@/hooks/use-ads"
import { AdGate } from "@/components/ad-gate"
import { createClient } from "@/lib/supabase/client"
import { motion } from "framer-motion"

interface LinkData {
  id: string
  short_code: string
  destination_url: string
  title: string
  description: string | null
  button_text: string
  is_active: boolean
}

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

function pickBestQuality(map: Record<string, string>): string {
  for (const q of ["1080p", "720p", "480p", "360p", "240p"]) {
    if (map[q]) return q
  }
  return Object.keys(map)[0] ?? ""
}

// Reads startapp from ALL possible sources Telegram can inject it
// Returns typed result so the page knows what to render
function resolveStartParam():
  | { type: "link"; code: string }
  | { type: "video"; id: string }
  | { type: "download"; id: string }
  | null {
  const read = (): string | null => {
    // 1. Telegram WebApp SDK — injected after tg.ready()
    const tg = window.Telegram?.WebApp
    if (tg?.initDataUnsafe?.start_param) return tg.initDataUnsafe.start_param
    // 2. URL query string ?startapp= or ?id=
    const p = new URLSearchParams(window.location.search)
    const qs = p.get("startapp") ?? p.get("id")
    if (qs) return qs
    // 3. URL hash — Telegram injects #tgWebAppStartParam= here
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
    return hash.get("startapp") ?? hash.get("id") ?? hash.get("tgWebAppStartParam") ?? null
  }

  const raw = read()
  if (!raw) return null
  if (raw.startsWith("go_"))   return { type: "link",     code: raw.slice(3) }
  if (raw.startsWith("link_")) return { type: "link",     code: raw.slice(5) }
  if (raw.startsWith("dl_"))   return { type: "download", id:   raw.slice(3) }
  return { type: "video", id: raw }
}

// ── Skeleton ─────────────────────────────────────────────────────────────────
function AppSkeleton() {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col">
      <div className="w-full aspect-video bg-[#1a1a2e] animate-pulse" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-[#1a1a2e] rounded-lg animate-pulse w-3/4" />
        <div className="h-3 bg-[#1a1a2e] rounded-lg animate-pulse w-1/3" />
        <div className="h-11 bg-[#1a1a2e] rounded-xl animate-pulse mt-4" />
      </div>
    </div>
  )
}

// ── Error ─────────────────────────────────────────────────────────────────────
function AppError({ message }: { message: string }) {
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

function RelatedCard({ video, onPlay }: { video: RelatedVideo; onPlay: (id: string) => void }) {
  return (
    <button onClick={() => onPlay(video.id)} className="flex flex-col w-full text-left group">
      <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-[#1a1a2e]">
        {video.poster
          ? <img src={video.poster} alt={video.title} className="w-full h-full object-cover" />
          : <div className="w-full h-full flex items-center justify-center"><Film className="w-5 h-5 text-white/20" /></div>
        }
        {video.duration && (
          <span className="absolute bottom-1 right-1 text-[9px] bg-black/80 text-white px-1.5 py-0.5 rounded font-medium">
            {video.duration}
          </span>
        )}
      </div>
      <div className="mt-1.5 px-0.5">
        <p className="text-white/90 text-[11px] font-medium leading-snug line-clamp-2 group-hover:text-violet-300 transition-colors">
          {video.title}
        </p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          {video.quality && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 font-medium">{video.quality}</span>
          )}
          {video.size && <span className="text-[9px] text-white/30">{video.size}</span>}
        </div>
      </div>
    </button>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
export default function HomePage() {
  const [mode, setMode]         = useState<"loading" | "video" | "link" | "download">("loading")
  const [session, setSession]   = useState<VideoSession | null>(null)
  const [linkData, setLinkData] = useState<LinkData | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)
  const [activeQ, setActiveQ]   = useState("")
  const [redirecting, setRedirecting] = useState(false)

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()
  const supabase = createClient()

  // ── Video loader ────────────────────────────────────────────────────────────
  function loadVideoSession(sessionId: string) {
    if (!/^[A-Za-z0-9_-]{6,32}$/.test(sessionId)) {
      setError("No valid video ID. Send a Terabox link to the bot and tap Watch.")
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
        setMode("video")
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  // ── Link loader ─────────────────────────────────────────────────────────────
  async function loadLinkData(code: string) {
    setLoading(true)
    const { data, error: err } = await supabase
      .from("shortened_links")
      .select("id, short_code, destination_url, title, description, button_text, is_active")
      .eq("short_code", code)
      .single()

    if (err || !data) {
      setError("This link does not exist or has expired")
    } else if (!data.is_active) {
      setError("This link has been deactivated")
    } else {
      supabase.rpc("increment_link_clicks", { link_id: data.id })
      setLinkData(data)
      setMode("link")
    }
    setLoading(false)
  }

  // ── Init — read startapp and load correct content ───────────────────────────
  useEffect(() => {
    const tryInit = () => {
      const tg = window.Telegram?.WebApp
      if (tg) { tg.ready(); tg.expand() }
    }
    tryInit()

    function attempt(): boolean {
      const result = resolveStartParam()
      if (!result) return false
      if (result.type === "link") {
        loadLinkData(result.code)
      } else if (result.type === "download") {
        // Redirect to download page — keep session ID, dl_ prefix stripped
        setMode("download")
        setLoading(false)
        // Navigate to /download with the session id
        window.location.replace("/download?startapp=" + result.id)
      } else {
        loadVideoSession(result.id)
      }
      return true
    }

    // First attempt immediately — covers cases where SDK is already ready
    if (!attempt()) {
      // SDK may not be ready yet — retry after 400ms
      const timer = setTimeout(() => {
        tryInit()
        if (!attempt()) {
          setError("No content ID found. Please tap Watch from the bot message.")
          setLoading(false)
        }
      }, 400)
      return () => clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Destination open ────────────────────────────────────────────────────────
  const handleLinkContinue = () => {
    if (!linkData) return
    setRedirecting(true)
    const url = linkData.destination_url
    const tg = (window as unknown as {
      Telegram?: { WebApp?: { openLink?: (url: string, opts?: { try_instant_view?: boolean }) => void } }
    }).Telegram?.WebApp
    if (tg?.openLink) {
      // try_instant_view: false forces external browser — required for Telegram WebApp
      tg.openLink(url, { try_instant_view: false })
      setTimeout(() => setRedirecting(false), 2000)
    } else {
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => setRedirecting(false), 1000)
    }
  }

  // ── Loading / ads ───────────────────────────────────────────────────────────
  if (loading || !adsChecked) return <AppSkeleton />
  if (showGate && !adReady) return <AdGate sdkReady={sdkReady} pageType="watch" onAdDone={fireAd} />

  // ── Link shortener page ─────────────────────────────────────────────────────
  if (mode === "link") {
    if (error || !linkData) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
          <div className="text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6 text-destructive" />
            </div>
            <p className="text-sm text-foreground font-medium">Link Not Found</p>
            <p className="text-xs text-muted-foreground">{error ?? "Link unavailable"}</p>
          </div>
        </div>
      )
    }
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div
          className="w-full max-w-sm space-y-6 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
          >
            <ExternalLink className="w-8 h-8 text-primary" />
          </motion.div>

          <motion.h1
            className="text-xl font-bold text-foreground text-balance"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            {linkData.title}
          </motion.h1>

          {linkData.description && (
            <motion.p
              className="text-sm text-muted-foreground leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
            >
              {linkData.description}
            </motion.p>
          )}

          <motion.div
            className="relative"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
          >
            <span className="absolute inset-0 rounded-xl bg-primary/30 animate-ping pointer-events-none" />
            <button
              onClick={handleLinkContinue}
              disabled={redirecting}
              className="relative w-full py-4 px-6 bg-primary text-primary-foreground rounded-xl font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-70 active:scale-95 transition-transform"
            >
              {redirecting
                ? <><Loader2 className="w-5 h-5 animate-spin" />Opening...</>
                : <><ExternalLink className="w-5 h-5" />{linkData.button_text}</>
              }
            </button>
          </motion.div>

          <motion.p
            className="text-[10px] text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            Opens in your browser
          </motion.p>
        </motion.div>
      </div>
    )
  }

  // ── Video error ─────────────────────────────────────────────────────────────
  if (error || !session) return <AppError message={error ?? "Video unavailable or link expired."} />

  // ── Video player ────────────────────────────────────────────────────────────
  const hasStream = !!session.stream_url
  const activeSrc = session.all_stream_urls && Object.keys(session.all_stream_urls).length > 0
    ? (session.all_stream_urls[activeQ] ?? session.stream_url ?? "")
    : (session.stream_url ?? "")

  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col overflow-x-hidden">
      {hasStream && (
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
      )}

      {!hasStream && session.poster && (
        <div className="w-full aspect-video bg-[#0d0d1a] relative overflow-hidden">
          <img src={session.poster} alt={session.title} className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Film className="w-10 h-10 text-white/20" />
            <p className="text-white/30 text-xs">No stream available</p>
          </div>
        </div>
      )}

      <div className="px-2 pt-3 pb-2">
        <h1 className="text-white text-sm font-semibold leading-snug break-words">{session.title}</h1>
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {session.duration && (
            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/40">
              <Clock className="w-2.5 h-2.5" />{session.duration}
            </span>
          )}
          {session.size && (
            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/40">
              <HardDrive className="w-2.5 h-2.5" />{session.size}
            </span>
          )}
          {activeQ && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 font-medium">
              {activeQ}
            </span>
          )}
        </div>
      </div>

      {session.related && session.related.length > 0 && (
        <div className="px-2 pb-8">
          <div className="h-px bg-white/5 mb-3" />
          <h2 className="text-white/40 text-[10px] uppercase tracking-widest mb-3">More Videos</h2>
          <div className="grid grid-cols-2 gap-x-2 gap-y-4">
            {session.related.map((v) => (
              <RelatedCard key={v.id} video={v} onPlay={loadVideoSession} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
