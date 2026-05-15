"use client"

import { useEffect, useState } from "react"
import {
  Download,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  FileVideo,
  Clock,
  HardDrive,
  Loader2,
} from "lucide-react"

interface DownloadSession {
  id: string
  title: string
  download_url: string
  poster: string | null
  size: string | null
  duration: string | null
  quality: string | null
}

function resolveSessionId(): string | null {
  const tg = window.Telegram?.WebApp
  if (tg?.initDataUnsafe?.start_param) return tg.initDataUnsafe.start_param
  const p = new URLSearchParams(window.location.search)
  const fromSearch = p.get("startapp") ?? p.get("id")
  if (fromSearch) return fromSearch
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
  return (
    hash.get("startapp") ??
    hash.get("id") ??
    hash.get("tgWebAppStartParam") ??
    null
  )
}

function DownloadSkeleton() {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col p-6 gap-5">
      <div className="w-full aspect-video bg-[#1a1a2e] rounded-2xl animate-pulse" />
      <div className="space-y-3">
        <div className="h-5 bg-[#1a1a2e] rounded-lg animate-pulse w-4/5" />
        <div className="h-3 bg-[#1a1a2e] rounded-lg animate-pulse w-2/5" />
      </div>
      <div className="h-13 bg-[#1a1a2e] rounded-xl animate-pulse mt-2" />
    </div>
  )
}

function DownloadError({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col items-center justify-center p-6 text-center gap-4">
      <div className="w-14 h-14 rounded-full bg-red-500/10 flex items-center justify-center">
        <AlertCircle className="w-7 h-7 text-red-400" />
      </div>
      <div>
        <h2 className="text-white font-semibold text-base mb-1">Download Unavailable</h2>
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

export default function DownloadPage() {
  const [session,   setSession]   = useState<DownloadSession | null>(null)
  const [loading,   setLoading]   = useState(true)
  const [error,     setError]     = useState<string | null>(null)
  const [triggered, setTriggered] = useState(false)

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

  function startDownload() {
    if (!session?.download_url) return
    setTriggered(true)
    // Create a hidden anchor and click it to trigger download
    const a = document.createElement("a")
    a.href = session.download_url
    a.download = session.title || "video"
    a.target = "_blank"
    a.rel = "noopener noreferrer"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  if (loading) return <DownloadSkeleton />
  if (error || !session) return <DownloadError message={error ?? "Download unavailable."} />

  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col overflow-x-hidden">

      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-5 pb-3">
        <button
          onClick={() => window.Telegram?.WebApp?.close?.()}
          className="w-8 h-8 flex items-center justify-center rounded-full bg-white/5 text-white/60 active:bg-white/10 transition-colors"
          aria-label="Close"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <span className="text-white/70 text-sm font-medium">Download</span>
      </div>

      {/* Poster / thumbnail */}
      <div className="mx-4 rounded-2xl overflow-hidden bg-[#1a1a2e] aspect-video flex items-center justify-center">
        {session.poster
          ? <img src={session.poster} alt={session.title} className="w-full h-full object-cover" />
          : <FileVideo className="w-12 h-12 text-white/10" />
        }
      </div>

      {/* File info */}
      <div className="px-4 pt-4 pb-2 space-y-2">
        <h1 className="text-white text-sm font-semibold leading-snug break-words">
          {session.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {session.quality && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-medium">
              {session.quality}
            </span>
          )}
          {session.duration && (
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
              <Clock className="w-3 h-3" />
              {session.duration}
            </span>
          )}
          {session.size && (
            <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-white/5 text-white/40">
              <HardDrive className="w-3 h-3" />
              {session.size}
            </span>
          )}
        </div>
      </div>

      {/* Download button */}
      <div className="px-4 pt-4 pb-8 space-y-3">
        {!triggered ? (
          <button
            onClick={startDownload}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-xl bg-violet-600 active:bg-violet-700 text-white text-sm font-semibold shadow-lg shadow-violet-900/40 transition-colors"
          >
            <Download className="w-4 h-4" />
            Download File
          </button>
        ) : (
          <div className="flex flex-col items-center gap-3 py-6">
            <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7 text-green-400" />
            </div>
            <p className="text-white/70 text-sm font-medium">Download started</p>
            <p className="text-white/30 text-xs text-center max-w-xs">
              Your file is downloading. Check your browser downloads or device notifications.
            </p>
            {/* Allow re-triggering in case browser blocked it */}
            <button
              onClick={startDownload}
              className="flex items-center gap-2 text-xs text-violet-400 px-4 py-2 rounded-lg border border-violet-500/20 mt-1"
            >
              <Download className="w-3 h-3" />
              Download again
            </button>
          </div>
        )}

        {/* Direct link fallback — in case browser blocks auto-download */}
        <a
          href={session.download_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-white/5 border border-white/10 text-white/50 text-sm transition-colors active:bg-white/10"
        >
          Open direct link
        </a>
      </div>

    </div>
  )
}
