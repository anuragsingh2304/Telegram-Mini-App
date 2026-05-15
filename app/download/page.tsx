"use client"

import { useEffect, useRef, useState } from "react"
import { Download, AlertCircle, CheckCircle2, FileVideo, Clock, HardDrive, Play, X, ChevronDown } from "lucide-react"
import { useAds } from "@/hooks/use-ads"
import { AdGate } from "@/components/ad-gate"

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

// ── Helpers ───────────────────────────────────────────────────────────────────
function resolveSessionId(): string | null {
  const tg = window.Telegram?.WebApp
  if (tg?.initDataUnsafe?.start_param) return tg.initDataUnsafe.start_param
  const p = new URLSearchParams(window.location.search)
  const fromSearch = p.get("startapp") ?? p.get("id")
  if (fromSearch) return fromSearch
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
  return hash.get("startapp") ?? hash.get("id") ?? hash.get("tgWebAppStartParam") ?? null
}

// Sort quality keys highest first: 1080p > 720p > 480p > 360p
function sortQualities(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const numA = parseInt(a) || 0
    const numB = parseInt(b) || 0
    return numB - numA
  })
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function DownloadSkeleton() {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col">
      <div className="w-full aspect-video bg-[#1a1a2e] animate-pulse" />
      <div className="px-2 pt-3 space-y-2.5">
        <div className="h-4 bg-[#1a1a2e] rounded-md animate-pulse w-4/5" />
        <div className="h-3 bg-[#1a1a2e] rounded-md animate-pulse w-1/3" />
      </div>
      <div className="px-2 mt-auto pb-8 pt-6">
        <div className="grid grid-cols-2 gap-2">
          <div className="h-12 bg-[#1a1a2e] rounded-xl animate-pulse" />
          <div className="h-12 bg-[#1a1a2e]/60 rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  )
}

// ── Error state ───────────────────────────────────────────────────────────────
function DownloadError({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 text-red-400" />
      </div>
      <div>
        <h2 className="text-white font-semibold text-base mb-1">Unavailable</h2>
        <p className="text-white/40 text-sm leading-relaxed max-w-xs">{message}</p>
      </div>
      <button
        onClick={() => window.Telegram?.WebApp?.close?.()}
        className="text-sm text-violet-400 px-4 py-2 rounded-lg border border-violet-500/30"
      >
        Close
      </button>
    </div>
  )
}

// ── Quality Download Popup ────────────────────────────────────────────────────
interface QualityPopupProps {
  session: DownloadSession
  onClose: () => void
  onDownloaded: (q: string) => void
  downloaded: Record<string, boolean>
}

function QualityPopup({ session, onClose, onDownloaded, downloaded }: QualityPopupProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const qualities = sortQualities(Object.keys(session.all_stream_urls))
  // Also offer a "direct" entry if download_url exists
  const hasDirectDl = !!session.download_url

  function triggerDownload(url: string, label: string) {
    const a = document.createElement("a")
    a.href = url
    a.download = `${session.title || "video"}_${label}`
    a.target = "_blank"
    a.rel = "noopener noreferrer"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    onDownloaded(label)
  }

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-end"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={(e) => { if (e.target === overlayRef.current) onClose() }}
    >
      <div className="w-full bg-[#13131f] rounded-t-2xl overflow-hidden">
        {/* Handle bar */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/10" />
        </div>

        {/* Title row */}
        <div className="flex items-center justify-between px-4 pt-2 pb-3 border-b border-white/5">
          <p className="text-white text-sm font-semibold">Select Quality</p>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center active:bg-white/10"
          >
            <X className="w-3.5 h-3.5 text-white/50" />
          </button>
        </div>

        {/* Quality rows */}
        <div className="px-4 py-3 space-y-2 pb-8">
          {qualities.map((q) => {
            const isDone = downloaded[q]
            return (
              <button
                key={q}
                onClick={() => triggerDownload(session.all_stream_urls[q], q)}
                className={`
                  flex items-center justify-between w-full px-4 py-3.5 rounded-xl transition-colors
                  ${isDone
                    ? "bg-green-500/10 border border-green-500/20"
                    : "bg-white/5 border border-white/8 active:bg-white/10"}
                `}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDone ? "bg-green-500/20" : "bg-violet-500/20"}`}>
                    {isDone
                      ? <CheckCircle2 className="w-4 h-4 text-green-400" />
                      : <Download className="w-4 h-4 text-violet-400" />
                    }
                  </div>
                  <div className="text-left">
                    <p className={`text-sm font-semibold ${isDone ? "text-green-300" : "text-white"}`}>{q}</p>
                    <p className="text-[10px] text-white/30">Stream quality</p>
                  </div>
                </div>
                {isDone && <span className="text-[10px] text-green-400 font-medium">Downloaded</span>}
              </button>
            )
          })}

          {/* Direct download row — full file */}
          {hasDirectDl && (
            <button
              onClick={() => triggerDownload(session.download_url!, "original")}
              className={`
                flex items-center justify-between w-full px-4 py-3.5 rounded-xl transition-colors
                ${downloaded["original"]
                  ? "bg-green-500/10 border border-green-500/20"
                  : "bg-violet-600/10 border border-violet-500/20 active:bg-violet-600/20"}
              `}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${downloaded["original"] ? "bg-green-500/20" : "bg-violet-500/30"}`}>
                  {downloaded["original"]
                    ? <CheckCircle2 className="w-4 h-4 text-green-400" />
                    : <Download className="w-4 h-4 text-violet-300" />
                  }
                </div>
                <div className="text-left">
                  <p className={`text-sm font-semibold ${downloaded["original"] ? "text-green-300" : "text-violet-200"}`}>
                    Original File
                  </p>
                  <p className="text-[10px] text-white/30">
                    {session.quality ?? "Best quality"}{session.size ? ` · ${session.size}` : ""}
                  </p>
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

// ── Main page ─────────────────────────────────────────────────────────────────
export default function DownloadPage() {
  const [session,    setSession]    = useState<DownloadSession | null>(null)
  const [loading,    setLoading]    = useState(true)
  const [error,      setError]      = useState<string | null>(null)
  const [showPopup,  setShowPopup]  = useState(false)
  const [downloaded, setDownloaded] = useState<Record<string, boolean>>({})

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()

  useEffect(() => {
    const tryInit = () => {
      const tg = window.Telegram?.WebApp
      if (tg) { tg.ready(); tg.expand() }
    }
    tryInit()

    function attemptLoad() {
      const id = resolveSessionId()
      if (!id || !/^[A-Za-z0-9_-]{6,16}$/.test(id)) return false
      fetch("/api/download?id=" + encodeURIComponent(id))
        .then(async (res) => {
          const json = await res.json()
          if (!res.ok || json.error) throw new Error(json.error ?? "Download unavailable or link expired.")
          setSession(json as DownloadSession)
        })
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false))
      return true
    }

    if (!attemptLoad()) {
      const timer = setTimeout(() => {
        tryInit()
        if (!attemptLoad()) {
          setError("No download ID found. Please tap Download from the bot message.")
          setLoading(false)
        }
      }, 400)
      return () => clearTimeout(timer)
    }
  }, [])

  function openWatch() {
    if (!session) return
    const id = resolveSessionId()
    if (!id) return
    window.location.href = `/watch?startapp=${id}`
  }

  const hasQualities = session && Object.keys(session.all_stream_urls ?? {}).length > 0
  const hasStream    = !!session?.stream_url
  const anyDownload  = session?.download_url || hasQualities

  // Show skeleton until BOTH session is loaded AND ads check is complete
  if (loading || !adsChecked) return <DownloadSkeleton />

  // Show ad gate popup — BEFORE showing any content
  if (showGate && !adReady) {
    return <AdGate sdkReady={sdkReady} pageType="download" onAdDone={fireAd} />
  }

  // Show error only after ads are resolved
  if (error || !session) return <DownloadError message={error ?? "Download unavailable."} />

  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col overflow-x-hidden">

      {/* Poster — full-width, no padding, bleeds edge to edge */}
      <div className="w-full aspect-video bg-[#1a1a2e] flex items-center justify-center overflow-hidden relative flex-shrink-0">
        {session.poster
          ? <img src={session.poster} alt={session.title} className="w-full h-full object-cover" />
          : <FileVideo className="w-12 h-12 text-white/10" />
        }
        <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0d0d1a] to-transparent" />
      </div>

      {/* File info — px-2 only */}
      <div className="px-2 pt-3 pb-2 space-y-2">
        <h1 className="text-white text-sm font-semibold leading-snug break-words">{session.title}</h1>
        <div className="flex flex-wrap items-center gap-1.5">
          {session.quality && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-violet-500/15 text-violet-300 font-medium border border-violet-500/20">
              {session.quality}
            </span>
          )}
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
        </div>
      </div>

      {/* Spacer pushes buttons to bottom */}
      <div className="flex-1" />

      {/* Action buttons — px-2, grid-cols-2 */}
      <div className="px-2 pb-8 pt-4">
        <div className="grid grid-cols-2 gap-2">
          {/* Download button — opens quality popup */}
          {anyDownload && (
            <button
              onClick={() => setShowPopup(true)}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-violet-600 active:bg-violet-700 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>
          )}

          {/* Watch Online button — navigates to /watch */}
          {hasStream && (
            <button
              onClick={openWatch}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/8 border border-white/10 text-white/80 text-sm font-semibold transition-colors active:bg-white/12"
            >
              <Play className="w-4 h-4 fill-white/80" />
              Watch Online
            </button>
          )}

          {/* If no stream, show a close button as the second col */}
          {!hasStream && (
            <button
              onClick={() => window.Telegram?.WebApp?.close?.()}
              className="flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white/5 border border-white/10 text-white/40 text-sm font-medium transition-colors"
            >
              Close
            </button>
          )}
        </div>

        {/* Any already-downloaded indicator */}
        {Object.keys(downloaded).length > 0 && (
          <div className="flex items-center justify-center gap-1.5 mt-3">
            <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
            <span className="text-[11px] text-green-400">
              {Object.keys(downloaded).length} download{Object.keys(downloaded).length > 1 ? "s" : ""} started
            </span>
          </div>
        )}
      </div>

      {/* Quality popup */}
      {showPopup && (
        <QualityPopup
          session={session}
          onClose={() => setShowPopup(false)}
          onDownloaded={(q) => {
            setDownloaded((prev) => ({ ...prev, [q]: true }))
          }}
          downloaded={downloaded}
        />
      )}
    </div>
  )
}
