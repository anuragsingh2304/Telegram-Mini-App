"use client"

// Root entry point — Telegram opens this page via BotFather mini app URL (just the domain).
// Reads startapp param and renders the correct content inline.
// No redirects — redirects lose the start_param context in Telegram WebApp.

import { useEffect, useRef, useState } from "react"
import { HlsPlayer } from "@/components/hls-player"
import { TicTacToe } from "@/components/tic-tac-toe"
import { AlertCircle, ArrowLeft, Film, Clock, HardDrive, ExternalLink, Loader2, Download, CheckCircle2, FileVideo, Play, X, ChevronDown } from "lucide-react"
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

interface DownloadSession {
  id: string
  title: string
  download_url: string | null
  stream_url: string | null
  all_stream_urls: Record<string, string>
  poster: string | null
  size: string | null
  duration: string | null
  quality: string | null
}

function sortQualities(keys: string[]): string[] {
  return [...keys].sort((a, b) => (parseInt(b) || 0) - (parseInt(a) || 0))
}

interface QualityPopupProps {
  session: DownloadSession
  onClose: () => void
  onDownloaded: (q: string) => void
  downloaded: Record<string, boolean>
}
function QualityPopup({ session, onClose, onDownloaded, downloaded }: QualityPopupProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const qualities = sortQualities(Object.keys(session.all_stream_urls ?? {}))

  function triggerDownload(url: string, label: string) {
    const a = document.createElement("a")
    a.href = url; a.download = `${session.title || "video"}_${label}`
    a.target = "_blank"; a.rel = "noopener noreferrer"
    document.body.appendChild(a); a.click(); document.body.removeChild(a)
    onDownloaded(label)
  }

  return (
    <div ref={overlayRef} className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={(e) => { if (e.target === overlayRef.current) onClose() }}>
      <div className="w-full bg-[#13131f] rounded-t-2xl overflow-hidden">
        <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full bg-white/10" /></div>
        <div className="flex items-center justify-between px-4 pt-2 pb-3 border-b border-white/5">
          <p className="text-white text-sm font-semibold">Select Quality</p>
          <button onClick={onClose} className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center"><X className="w-3.5 h-3.5 text-white/50" /></button>
        </div>
        <div className="px-4 py-3 space-y-2 pb-8">
          {qualities.map((q) => (
            <button key={q} onClick={() => triggerDownload(session.all_stream_urls[q], q)}
              className={`flex items-center justify-between w-full px-4 py-3.5 rounded-xl transition-colors ${downloaded[q] ? "bg-green-500/10 border border-green-500/20" : "bg-white/5 border border-white/8 active:bg-white/10"}`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${downloaded[q] ? "bg-green-500/20" : "bg-violet-500/20"}`}>
                  {downloaded[q] ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Download className="w-4 h-4 text-violet-400" />}
                </div>
                <div className="text-left">
                  <p className={`text-sm font-semibold ${downloaded[q] ? "text-green-300" : "text-white"}`}>{q}</p>
                  <p className="text-[10px] text-white/30">Stream quality</p>
                </div>
              </div>
              {downloaded[q] && <span className="text-[10px] text-green-400 font-medium">Downloaded</span>}
            </button>
          ))}
          {session.download_url && (
            <button onClick={() => triggerDownload(session.download_url!, "original")}
              className={`flex items-center justify-between w-full px-4 py-3.5 rounded-xl transition-colors ${downloaded["original"] ? "bg-green-500/10 border border-green-500/20" : "bg-violet-600/10 border border-violet-500/20 active:bg-violet-600/20"}`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${downloaded["original"] ? "bg-green-500/20" : "bg-violet-500/30"}`}>
                  {downloaded["original"] ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : <Download className="w-4 h-4 text-violet-300" />}
                </div>
                <div className="text-left">
                  <p className={`text-sm font-semibold ${downloaded["original"] ? "text-green-300" : "text-violet-200"}`}>Original File</p>
                  <p className="text-[10px] text-white/30">{session.quality ?? "Best quality"}{session.size ? ` · ${session.size}` : ""}</p>
                </div>
              </div>
              {downloaded["original"] && <span className="text-[10px] text-green-400 font-medium">Downloaded</span>}
            </button>
          )}
        </div>
      </div>
    </div>
  )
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
  const [mode, setMode]                   = useState<"loading" | "video" | "link" | "download">("loading")
  const [session, setSession]             = useState<VideoSession | null>(null)
  const [downloadSession, setDownSession] = useState<DownloadSession | null>(null)
  const [showPopup, setShowPopup]         = useState(false)
  const [dlDone, setDlDone]               = useState<Record<string, boolean>>({})
  const [linkData, setLinkData]           = useState<LinkData | null>(null)
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState<string | null>(null)
  const [activeQ, setActiveQ]             = useState("")
  const [redirecting, setRedirecting]     = useState(false)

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

  // ── Download loader ─────────────────────────────────────────────────────────
  function loadDownloadSession(sessionId: string) {
    if (!/^[A-Za-z0-9_-]{6,64}$/.test(sessionId)) {
      setError("No valid download ID.")
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    fetch("/api/download?id=" + encodeURIComponent(sessionId))
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok || json.error) throw new Error(json.error ?? "Download unavailable or link expired.")
        setDownSession(json as DownloadSession)
        setMode("download")
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  // ── Init ────────────────────────────────────────────────────────────────────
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
        loadDownloadSession(result.id)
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
          // No start_param — visitor opened the URL directly, show the game
          setMode("loading")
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

  // ── No start_param — show Tic Tac Toe game ──────────────────────────────────
  if (!error && mode === "loading") return <TicTacToe />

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

  // ── Download page (inline, no redirect) ────────────────────────────────────
  if (mode === "download") {
    if (error || !downloadSession) {
      return (
        <div className="min-h-screen bg-[#0d0d1a] flex flex-col items-center justify-center p-6 text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-7 h-7 text-red-400" />
          </div>
          <div>
            <h2 className="text-white font-semibold text-base mb-1">Unavailable</h2>
            <p className="text-white/40 text-sm leading-relaxed max-w-xs">{error ?? "Download unavailable."}</p>
          </div>
          <button onClick={() => window.Telegram?.WebApp?.close?.()}
            className="text-sm text-violet-400 px-4 py-2 rounded-lg border border-violet-500/30">Close</button>
        </div>
      )
    }
    const hasQualities = Object.keys(downloadSession.all_stream_urls ?? {}).length > 0
    const hasStream    = !!downloadSession.stream_url
    const anyDownload  = downloadSession.download_url || hasQualities
    return (
      <div className="min-h-screen bg-[#0d0d1a] flex flex-col overflow-x-hidden">
        <div className="w-full aspect-video bg-[#1a1a2e] flex items-center justify-center overflow-hidden relative flex-shrink-0">
          {downloadSession.poster
            ? <img src={downloadSession.poster} alt={downloadSession.title} className="w-full h-full object-cover" />
            : <FileVideo className="w-12 h-12 text-white/10" />
          }
          <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0d0d1a] to-transparent" />
        </div>
        <div className="px-2 pt-3 pb-2 space-y-2">
          <h1 className="text-white text-sm font-semibold leading-snug break-words">{downloadSession.title}</h1>
          <div className="flex flex-wrap items-center gap-1.5">
            {downloadSession.quality && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 font-medium border border-violet-500/20">{downloadSession.quality}</span>
            )}
            {downloadSession.duration && (
              <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/40">
                <Clock className="w-2.5 h-2.5" />{downloadSession.duration}
              </span>
            )}
            {downloadSession.size && (
              <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-white/5 text-white/40">
                <HardDrive className="w-2.5 h-2.5" />{downloadSession.size}
              </span>
            )}
          </div>
        </div>
        <div className="flex-1" />
        <div className="px-2 pb-8 pt-4">
          <div className="grid grid-cols-2 gap-2">
            {anyDownload && (
              <button onClick={() => setShowPopup(true)}
                className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-violet-600 active:bg-violet-700 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 transition-colors">
                <Download className="w-4 h-4" />Download<ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
            )}
            {hasStream && (
              <button onClick={() => { setSession({ id: downloadSession.id, stream_url: downloadSession.stream_url!, download_url: downloadSession.download_url, title: downloadSession.title, poster: downloadSession.poster, size: downloadSession.size, duration: downloadSession.duration, quality: downloadSession.quality, all_stream_urls: downloadSession.all_stream_urls, channel_url: null, related: [] }); setActiveQ(sortQualities(Object.keys(downloadSession.all_stream_urls ?? {}))[0] ?? ""); setMode("video") }}
                className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/8 border border-white/10 text-white/80 text-sm font-semibold transition-colors active:bg-white/12">
                <Play className="w-4 h-4 fill-white/80" />Watch Online
              </button>
            )}
            {!hasStream && (
              <button onClick={() => window.Telegram?.WebApp?.close?.()}
                className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white/40 text-sm font-medium transition-colors">Close</button>
            )}
          </div>
          {Object.keys(dlDone).length > 0 && (
            <div className="flex items-center justify-center gap-1.5 mt-3">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
              <span className="text-[11px] text-green-400">{Object.keys(dlDone).length} download{Object.keys(dlDone).length > 1 ? "s" : ""} started</span>
            </div>
          )}
        </div>
        {showPopup && (
          <QualityPopup session={downloadSession} onClose={() => setShowPopup(false)}
            onDownloaded={(q) => setDlDone((p) => ({ ...p, [q]: true }))} downloaded={dlDone} />
        )}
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
