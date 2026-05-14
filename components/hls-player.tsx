"use client"

import { useEffect, useRef, useState } from "react"
import Hls from "hls.js"
import { Play, Pause, Volume2, VolumeX, Maximize, Loader2 } from "lucide-react"

interface HlsPlayerProps {
  src: string          // m3u8 URL
  title?: string
  poster?: string
}

export function HlsPlayer({ src, title, poster }: HlsPlayerProps) {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const hlsRef    = useRef<Hls | null>(null)

  const [playing,  setPlaying]  = useState(false)
  const [muted,    setMuted]    = useState(false)
  const [progress, setProgress] = useState(0)       // 0-100
  const [duration, setDuration] = useState(0)       // seconds
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState<string | null>(null)

  // ── Attach HLS ────────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    setLoading(true)
    setError(null)

    const attach = (url: string) => {
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 60,
        })
        hlsRef.current = hls
        hls.loadSource(url)
        hls.attachMedia(video)
        hls.on(Hls.Events.MANIFEST_PARSED, () => setLoading(false))
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) {
            setError("Failed to load stream. The link may have expired.")
            setLoading(false)
          }
        })
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        // Safari native HLS
        video.src = url
        video.addEventListener("loadedmetadata", () => setLoading(false), { once: true })
      } else {
        setError("Your browser does not support HLS playback.")
        setLoading(false)
      }
    }

    attach(src)

    return () => {
      hlsRef.current?.destroy()
      hlsRef.current = null
    }
  }, [src])

  // ── Playback events ───────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100)
      }
    }
    const onLoadedMetadata = () => setDuration(video.duration)
    const onPlay    = () => setPlaying(true)
    const onPause   = () => setPlaying(false)
    const onWaiting = () => setLoading(true)
    const onPlaying = () => setLoading(false)
    const onEnded   = () => setPlaying(false)

    video.addEventListener("timeupdate",    onTimeUpdate)
    video.addEventListener("loadedmetadata", onLoadedMetadata)
    video.addEventListener("play",    onPlay)
    video.addEventListener("pause",   onPause)
    video.addEventListener("waiting", onWaiting)
    video.addEventListener("playing", onPlaying)
    video.addEventListener("ended",   onEnded)

    return () => {
      video.removeEventListener("timeupdate",    onTimeUpdate)
      video.removeEventListener("loadedmetadata", onLoadedMetadata)
      video.removeEventListener("play",    onPlay)
      video.removeEventListener("pause",   onPause)
      video.removeEventListener("waiting", onWaiting)
      video.removeEventListener("playing", onPlaying)
      video.removeEventListener("ended",   onEnded)
    }
  }, [])

  // ── Controls ──────────────────────────────────────────────────────────────
  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    playing ? v.pause() : v.play().catch(() => {})
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
  }

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current
    if (!v || !v.duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct  = (e.clientX - rect.left) / rect.width
    v.currentTime = pct * v.duration
  }

  const fullscreen = () => {
    const v = videoRef.current
    if (!v) return
    if (v.requestFullscreen) v.requestFullscreen()
    else if ((v as any).webkitEnterFullscreen) (v as any).webkitEnterFullscreen()
  }

  const fmt = (s: number) => {
    if (!s || isNaN(s)) return "0:00"
    const m = Math.floor(s / 60)
    const sec = String(Math.floor(s % 60)).padStart(2, "0")
    return `${m}:${sec}`
  }

  const currentTime = duration ? (progress / 100) * duration : 0

  return (
    <div className="w-full bg-black rounded-sm overflow-hidden">
      {/* Video element — hidden native controls */}
      <div className="relative aspect-video bg-black group">
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          poster={poster}
          playsInline
          preload="metadata"
        />

        {/* Loading spinner */}
        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <Loader2 className="w-10 h-10 text-white animate-spin" />
          </div>
        )}

        {/* Error state */}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-4 text-center">
            <p className="text-white text-sm font-medium">{error}</p>
            <p className="text-white/50 text-xs mt-1">Try refreshing the link from the bot.</p>
          </div>
        )}

        {/* Play/Pause tap overlay */}
        {!error && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            aria-label={playing ? "Pause" : "Play"}
          >
            <div className="w-14 h-14 rounded-full bg-black/50 flex items-center justify-center">
              {playing
                ? <Pause className="w-7 h-7 text-white" />
                : <Play  className="w-7 h-7 text-white ml-1" />}
            </div>
          </button>
        )}
      </div>

      {/* ── Controls bar ─────────────────────────────────────────────────── */}
      {!error && (
        <div className="bg-black px-3 pb-3 pt-2 space-y-2">
          {/* Progress bar */}
          <div
            className="w-full h-1.5 bg-white/20 rounded-full cursor-pointer relative"
            onClick={seek}
          >
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          {/* Buttons + time */}
          <div className="flex items-center gap-2">
            <button onClick={togglePlay} className="text-white hover:text-primary transition-colors">
              {playing
                ? <Pause className="w-5 h-5" />
                : <Play  className="w-5 h-5" />}
            </button>

            <button onClick={toggleMute} className="text-white hover:text-primary transition-colors">
              {muted
                ? <VolumeX className="w-5 h-5" />
                : <Volume2 className="w-5 h-5" />}
            </button>

            <span className="text-white/60 text-xs flex-1">
              {fmt(currentTime)} / {fmt(duration)}
            </span>

            <button onClick={fullscreen} className="text-white hover:text-primary transition-colors">
              <Maximize className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
