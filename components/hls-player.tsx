"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Hls from "hls.js"
import { Play, Pause, Volume2, VolumeX, Maximize, Loader2, RotateCcw } from "lucide-react"

interface HlsPlayerProps {
  src: string
  title?: string
  poster?: string
}

function fmt(s: number): string {
  if (!s || isNaN(s) || !isFinite(s)) return "0:00"
  const m = Math.floor(s / 60)
  const sec = String(Math.floor(s % 60)).padStart(2, "0")
  return `${m}:${sec}`
}

export function HlsPlayer({ src, title, poster }: HlsPlayerProps) {
  const videoRef  = useRef<HTMLVideoElement>(null)
  const hlsRef    = useRef<Hls | null>(null)
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [playing,      setPlaying]      = useState(false)
  const [muted,        setMuted]        = useState(false)
  const [progress,     setProgress]     = useState(0)
  const [duration,     setDuration]     = useState(0)
  const [buffered,     setBuffered]     = useState(0)
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState<string | null>(null)
  const [showControls, setShowControls] = useState(true)

  // ── Auto-hide controls after 3s of inactivity ────────────────────────────
  const resetControlsTimer = useCallback(() => {
    setShowControls(true)
    if (controlsTimer.current) clearTimeout(controlsTimer.current)
    controlsTimer.current = setTimeout(() => {
      setShowControls(false)
    }, 3000)
  }, [])

  // ── Attach HLS.js ─────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video || !src) return

    setLoading(true)
    setError(null)
    setProgress(0)
    setDuration(0)

    const cleanup = () => {
      hlsRef.current?.destroy()
      hlsRef.current = null
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker:        true,
        lowLatencyMode:      false,
        backBufferLength:    30,
        maxBufferLength:     20,
        maxMaxBufferLength:  40,
        xhrSetup: (xhr) => {
          // Allow cross-origin m3u8 / segment requests
          xhr.withCredentials = false
        },
      })
      hlsRef.current = hls
      hls.loadSource(src)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false)
        // Attempt autoplay — will silently fail on browsers that block it.
        // User can then tap play manually.
        video.play().catch(() => { /* autoplay blocked — user taps play */ })
      })
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        console.error("[v0] HLS error:", data.type, data.details, data.fatal)
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              // Try to recover network errors
              hls.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError()
              break
            default:
              setError("Stream failed to load. The link may have expired.")
              setLoading(false)
              break
          }
        }
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari / iOS native HLS
      video.src = src
      video.crossOrigin = "anonymous"
      video.addEventListener("loadedmetadata", () => {
        setLoading(false)
        video.play().catch(() => {})
      }, { once: true })
      video.addEventListener("error", () => {
        setError("Stream failed to load. The link may have expired.")
        setLoading(false)
      }, { once: true })
    } else {
      setError("HLS playback is not supported in this browser.")
      setLoading(false)
    }

    return cleanup
  }, [src])

  // ── Video events ──────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100)
      }
      // Buffered
      if (video.buffered.length > 0 && video.duration) {
        setBuffered((video.buffered.end(video.buffered.length - 1) / video.duration) * 100)
      }
    }
    const onLoaded  = () => setDuration(video.duration)
    const onPlay    = () => { setPlaying(true);  resetControlsTimer() }
    const onPause   = () => { setPlaying(false); setShowControls(true) }
    const onWaiting = () => setLoading(true)
    const onPlaying = () => setLoading(false)
    const onEnded   = () => { setPlaying(false); setShowControls(true) }

    video.addEventListener("timeupdate",     onTimeUpdate)
    video.addEventListener("loadedmetadata", onLoaded)
    video.addEventListener("play",           onPlay)
    video.addEventListener("pause",          onPause)
    video.addEventListener("waiting",        onWaiting)
    video.addEventListener("playing",        onPlaying)
    video.addEventListener("ended",          onEnded)

    return () => {
      video.removeEventListener("timeupdate",     onTimeUpdate)
      video.removeEventListener("loadedmetadata", onLoaded)
      video.removeEventListener("play",           onPlay)
      video.removeEventListener("pause",          onPause)
      video.removeEventListener("waiting",        onWaiting)
      video.removeEventListener("playing",        onPlaying)
      video.removeEventListener("ended",          onEnded)
    }
  }, [resetControlsTimer])

  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    if (playing) { v.pause() } else { v.play().catch(() => {}) }
    resetControlsTimer()
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    resetControlsTimer()
  }

  const seek = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const v = videoRef.current
    if (!v || !v.duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    v.currentTime = pct * v.duration
    resetControlsTimer()
  }

  const fullscreen = () => {
    const v = videoRef.current
    if (!v) return
    if (v.requestFullscreen)             v.requestFullscreen()
    else if ((v as any).webkitEnterFullscreen) (v as any).webkitEnterFullscreen()
    resetControlsTimer()
  }

  const retry = () => {
    setError(null)
    setLoading(true)
    const v = videoRef.current
    if (!v) return
    if (hlsRef.current) {
      hlsRef.current.startLoad()
    } else {
      v.load()
    }
  }

  const currentTime = duration ? (progress / 100) * duration : 0

  return (
    <div
      className="w-full bg-black select-none"
      onMouseMove={resetControlsTimer}
      onTouchStart={resetControlsTimer}
    >
      <div className="relative w-full aspect-video bg-black">
        {/* ── Video element ──────────────────────────────────────────────── */}
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          poster={poster}
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
        />

        {/* ── Buffering / initial loading spinner ───────────────────────── */}
        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
            <Loader2 className="w-12 h-12 text-white animate-spin opacity-80" />
          </div>
        )}

        {/* ── Error state ───────────────────────────────────────────────── */}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-6 text-center gap-4">
            <p className="text-white/80 text-sm leading-relaxed">{error}</p>
            <button
              onClick={retry}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium hover:bg-violet-500 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        )}

        {/* ── Tap overlay for play/pause ─────────────────────────────────── */}
        {!error && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 w-full h-full"
            aria-label={playing ? "Pause" : "Play"}
            style={{ background: "transparent" }}
          />
        )}

        {/* ── Controls overlay ──────────────────────────────────────────── */}
        {!error && (
          <div
            className="absolute inset-x-0 bottom-0 transition-opacity duration-300"
            style={{ opacity: showControls ? 1 : 0, pointerEvents: showControls ? "auto" : "none" }}
          >
            {/* Gradient scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

            <div className="relative px-3 pb-3 pt-8 space-y-2">
              {/* Title */}
              {title && (
                <p className="text-white/90 text-xs font-medium truncate drop-shadow">{title}</p>
              )}

              {/* Seekbar */}
              <div
                className="relative w-full h-1 bg-white/20 rounded-full cursor-pointer group"
                onClick={seek}
                onTouchStart={seek}
              >
                {/* Buffered */}
                <div
                  className="absolute inset-y-0 left-0 bg-white/30 rounded-full"
                  style={{ width: `${buffered}%` }}
                />
                {/* Progress */}
                <div
                  className="absolute inset-y-0 left-0 bg-violet-500 rounded-full"
                  style={{ width: `${progress}%` }}
                />
                {/* Thumb */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-violet-400 rounded-full shadow -ml-1.5 group-active:scale-125 transition-transform"
                  style={{ left: `${progress}%` }}
                />
              </div>

              {/* Buttons row */}
              <div className="flex items-center gap-3">
                {/* Play/Pause */}
                <button
                  onClick={togglePlay}
                  className="text-white hover:text-violet-300 transition-colors"
                  aria-label={playing ? "Pause" : "Play"}
                >
                  {playing
                    ? <Pause className="w-5 h-5" />
                    : <Play  className="w-5 h-5" />}
                </button>

                {/* Mute */}
                <button
                  onClick={toggleMute}
                  className="text-white hover:text-violet-300 transition-colors"
                  aria-label={muted ? "Unmute" : "Mute"}
                >
                  {muted
                    ? <VolumeX className="w-5 h-5" />
                    : <Volume2 className="w-5 h-5" />}
                </button>

                {/* Time */}
                <span className="text-white/60 text-xs flex-1 tabular-nums">
                  {fmt(currentTime)} / {fmt(duration)}
                </span>

                {/* Fullscreen */}
                <button
                  onClick={fullscreen}
                  className="text-white hover:text-violet-300 transition-colors"
                  aria-label="Fullscreen"
                >
                  <Maximize className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Center play icon when paused ──────────────────────────────── */}
        {!error && !playing && !loading && showControls && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
