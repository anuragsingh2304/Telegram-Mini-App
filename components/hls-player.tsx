"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Hls from "hls.js"
import { Play, Pause, Volume2, VolumeX, Maximize, Minimize, Loader2, RotateCcw, Settings } from "lucide-react"

interface HlsPlayerProps {
  src: string
  title?: string
  poster?: string
  qualityMap?: Record<string, string>
  defaultQuality?: string
  onQualityChange?: (q: string, url: string) => void
}

function fmt(s: number): string {
  if (!s || isNaN(s) || !isFinite(s)) return "0:00"
  const m = Math.floor(s / 60)
  const sec = String(Math.floor(s % 60)).padStart(2, "0")
  return `${m}:${sec}`
}

const QUALITY_ORDER = ["240p", "360p", "480p", "720p", "1080p", "4K"]
function sortQualities(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const ia = QUALITY_ORDER.indexOf(a)
    const ib = QUALITY_ORDER.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    return parseInt(a) - parseInt(b)
  })
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

// Telegram WebApp type shim
declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        requestFullscreen?: () => void
        exitFullscreen?: () => void
        isFullscreen?: boolean
        isVersionAtLeast?: (v: string) => boolean
        onEvent?: (event: string, cb: () => void) => void
        offEvent?: (event: string, cb: () => void) => void
      }
    }
  }
}

export function HlsPlayer({
  src,
  title,
  poster,
  qualityMap = {},
  defaultQuality,
  onQualityChange,
}: HlsPlayerProps) {
  const videoRef      = useRef<HTMLVideoElement>(null)
  const hlsRef        = useRef<Hls | null>(null)
  const timerRef      = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [playing,       setPlaying]       = useState(false)
  const [muted,         setMuted]         = useState(false)
  const [progress,      setProgress]      = useState(0)
  const [duration,      setDuration]      = useState(0)
  const [buffered,      setBuffered]      = useState(0)
  const [loading,       setLoading]       = useState(true)
  const [error,         setError]         = useState<string | null>(null)
  const [showControls,  setShowControls]  = useState(true)
  // "quality" | "speed" | null
  const [settingsTab,   setSettingsTab]   = useState<"quality" | "speed" | null>(null)
  const [activeSrc,     setActiveSrc]     = useState(src)
  const [activeQuality, setActiveQuality] = useState(defaultQuality ?? "")
  const [speed,         setSpeed]         = useState(1)
  const [isTgFullscreen, setIsTgFullscreen] = useState(false)

  const qualities = sortQualities(Object.keys(qualityMap))
  const hasQualities = qualities.length > 1

  // ── Auto-hide controls ──────────────────────────────────────────────────
  const resetTimer = useCallback(() => {
    setShowControls(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setShowControls(false), 3500)
  }, [])

  // ── Telegram fullscreen events ──────────────────────────────────────────
  useEffect(() => {
    const tg = window.Telegram?.WebApp
    if (!tg) return

    const onFsChange = () => {
      setIsTgFullscreen(tg.isFullscreen ?? false)
    }

    tg.onEvent?.("fullscreenChanged", onFsChange)
    return () => tg.offEvent?.("fullscreenChanged", onFsChange)
  }, [])

  // ── Load / reload source ────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeSrc) return

    setLoading(true)
    setError(null)
    setProgress(0)
    setDuration(0)

    const savedTime = video.currentTime

    const cleanup = () => {
      hlsRef.current?.destroy()
      hlsRef.current = null
    }

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker:       true,
        lowLatencyMode:     false,
        backBufferLength:   30,
        maxBufferLength:    20,
        maxMaxBufferLength: 40,
        xhrSetup: (xhr) => { xhr.withCredentials = false },
      })
      hlsRef.current = hls
      hls.loadSource(activeSrc)
      hls.attachMedia(video)

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setLoading(false)
        if (savedTime > 0) video.currentTime = savedTime
        video.playbackRate = speed
        video.play().catch(() => {})
      })

      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad()
              break
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError()
              break
            default:
              setError("Stream failed to load. The link may have expired.")
              setLoading(false)
          }
        }
      })
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = activeSrc
      video.crossOrigin = "anonymous"
      video.addEventListener("loadedmetadata", () => {
        setLoading(false)
        video.playbackRate = speed
        video.play().catch(() => {})
      }, { once: true })
      video.addEventListener("error", () => {
        setError("Stream failed to load.")
        setLoading(false)
      }, { once: true })
    } else {
      setError("HLS playback is not supported in this browser.")
      setLoading(false)
    }

    return cleanup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSrc])

  // ── Video events ────────────────────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onTimeUpdate = () => {
      if (video.duration) {
        setProgress((video.currentTime / video.duration) * 100)
      }
      if (video.buffered.length > 0 && video.duration) {
        setBuffered((video.buffered.end(video.buffered.length - 1) / video.duration) * 100)
      }
    }
    const onLoaded  = () => setDuration(video.duration)
    const onPlay    = () => { setPlaying(true);  resetTimer() }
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
  }, [resetTimer])

  // ── Controls ────────────────────────────────────────────────────────────
  const togglePlay = () => {
    const v = videoRef.current
    if (!v) return
    playing ? v.pause() : v.play().catch(() => {})
    resetTimer()
  }

  const toggleMute = () => {
    const v = videoRef.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    resetTimer()
  }

  const seek = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const v = videoRef.current
    if (!v || !v.duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    v.currentTime = pct * v.duration
    resetTimer()
  }

  // ── Fullscreen via Telegram WebApp API (Bot API 8.0+) ──────────────────
  // Telegram WebView blocks the native DOM requestFullscreen() API.
  // The correct approach is Telegram.WebApp.requestFullscreen() which
  // makes the entire mini app fullscreen — we then CSS-fill the video.
  const toggleFullscreen = () => {
    const tg = window.Telegram?.WebApp
    if (tg?.requestFullscreen && tg?.exitFullscreen) {
      if (isTgFullscreen) {
        tg.exitFullscreen()
      } else {
        tg.requestFullscreen()
      }
    } else {
      // Fallback for non-Telegram browsers (desktop preview, Safari)
      const v = videoRef.current
      if (!v) return
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {})
      } else if (v.requestFullscreen) {
        v.requestFullscreen().catch(() => {})
      } else if ((v as unknown as { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen) {
        ;(v as unknown as { webkitEnterFullscreen: () => void }).webkitEnterFullscreen()
      }
    }
    resetTimer()
  }

  const switchQuality = (q: string) => {
    const url = qualityMap[q]
    if (!url) return
    setActiveQuality(q)
    setSettingsTab(null)
    setActiveSrc(url)
    onQualityChange?.(q, url)
    resetTimer()
  }

  const changeSpeed = (s: number) => {
    const v = videoRef.current
    if (v) v.playbackRate = s
    setSpeed(s)
    setSettingsTab(null)
    resetTimer()
  }

  const retry = () => {
    setError(null)
    setLoading(true)
    const v = videoRef.current
    if (!v) return
    if (hlsRef.current) hlsRef.current.startLoad()
    else v.load()
  }

  const currentTime = duration ? (progress / 100) * duration : 0

  return (
    <div
      className="w-full bg-black select-none"
      onMouseMove={resetTimer}
      onTouchStart={resetTimer}
    >
      {/* When Telegram fullscreen is active, the video fills the whole viewport */}
      <div
        className="relative w-full bg-black"
        style={
          isTgFullscreen
            ? { position: "fixed", inset: 0, zIndex: 9999, aspectRatio: "unset" }
            : { aspectRatio: "16/9" }
        }
      >
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          poster={poster}
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
        />

        {/* Loading */}
        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
            <Loader2 className="w-10 h-10 text-white animate-spin opacity-80" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-6 text-center gap-4">
            <p className="text-white/70 text-sm leading-relaxed">{error}</p>
            <button
              onClick={retry}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 text-white text-sm font-medium"
            >
              <RotateCcw className="w-4 h-4" />
              Retry
            </button>
          </div>
        )}

        {/* Settings popup — Quality + Speed tabs */}
        {settingsTab && (
          <div className="absolute bottom-16 right-3 z-30 bg-[#1a1a2e]/96 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl min-w-[140px]">
            {/* Tab bar */}
            <div className="flex border-b border-white/10">
              {hasQualities && (
                <button
                  onClick={() => setSettingsTab("quality")}
                  className={`flex-1 py-2 text-[11px] font-medium transition-colors ${
                    settingsTab === "quality" ? "text-violet-300 bg-violet-500/10" : "text-white/40 hover:text-white/70"
                  }`}
                >
                  Quality
                </button>
              )}
              <button
                onClick={() => setSettingsTab("speed")}
                className={`flex-1 py-2 text-[11px] font-medium transition-colors ${
                  settingsTab === "speed" ? "text-violet-300 bg-violet-500/10" : "text-white/40 hover:text-white/70"
                }`}
              >
                Speed
              </button>
            </div>

            {/* Quality list */}
            {settingsTab === "quality" && hasQualities &&
              qualities.map((q) => (
                <button
                  key={q}
                  onClick={() => switchQuality(q)}
                  className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between gap-6 transition-colors ${
                    activeQuality === q ? "bg-violet-600 text-white" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  {q}
                  {activeQuality === q && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </button>
              ))
            }

            {/* Speed list */}
            {settingsTab === "speed" &&
              SPEEDS.map((s) => (
                <button
                  key={s}
                  onClick={() => changeSpeed(s)}
                  className={`w-full px-4 py-2.5 text-sm text-left flex items-center justify-between gap-6 transition-colors ${
                    speed === s ? "bg-violet-600 text-white" : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  {s === 1 ? "Normal" : `${s}x`}
                  {speed === s && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                </button>
              ))
            }
          </div>
        )}

        {/* Tap overlay — play/pause + dismiss settings */}
        {!error && (
          <button
            onClick={() => { setSettingsTab(null); togglePlay() }}
            className="absolute inset-0 w-full h-full"
            aria-label={playing ? "Pause" : "Play"}
            style={{ background: "transparent" }}
          />
        )}

        {/* Center play icon */}
        {!error && !playing && !loading && showControls && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}

        {/* Controls overlay */}
        {!error && (
          <div
            className="absolute inset-x-0 bottom-0 transition-opacity duration-300"
            style={{ opacity: showControls ? 1 : 0, pointerEvents: showControls ? "auto" : "none" }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
            <div className="relative px-3 pb-3 pt-6 space-y-2">

              {/* Seekbar */}
              <div
                className="relative w-full h-1 bg-white/20 rounded-full cursor-pointer group"
                onClick={seek}
                onTouchStart={seek}
              >
                <div className="absolute inset-y-0 left-0 bg-white/30 rounded-full" style={{ width: `${buffered}%` }} />
                <div className="absolute inset-y-0 left-0 bg-violet-500 rounded-full" style={{ width: `${progress}%` }} />
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-violet-400 rounded-full shadow -ml-1.5 transition-transform group-active:scale-125"
                  style={{ left: `${progress}%` }}
                />
              </div>

              {/* Button row */}
              <div className="flex items-center gap-3">
                {/* Play/Pause */}
                <button onClick={togglePlay} className="text-white" aria-label={playing ? "Pause" : "Play"}>
                  {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>

                {/* Mute */}
                <button onClick={toggleMute} className="text-white" aria-label={muted ? "Unmute" : "Mute"}>
                  {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>

                {/* Timecode */}
                <span className="text-white/60 text-xs flex-1 tabular-nums">
                  {fmt(currentTime)} / {fmt(duration)}
                </span>

                {/* Settings (Quality + Speed) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    // Open to speed tab if no quality options, otherwise quality
                    setSettingsTab((prev) => {
                      if (prev) return null
                      return hasQualities ? "quality" : "speed"
                    })
                    resetTimer()
                  }}
                  className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded transition-colors ${
                    settingsTab ? "text-violet-300 bg-violet-500/20" : "text-white/70"
                  }`}
                  aria-label="Settings"
                >
                  <Settings className="w-3.5 h-3.5" />
                  {speed !== 1 ? `${speed}x` : activeQuality || ""}
                </button>

                {/* Fullscreen — uses Telegram.WebApp.requestFullscreen() */}
                <button
                  onClick={toggleFullscreen}
                  className="text-white"
                  aria-label={isTgFullscreen ? "Exit fullscreen" : "Fullscreen"}
                >
                  {isTgFullscreen
                    ? <Minimize className="w-4 h-4" />
                    : <Maximize className="w-4 h-4" />
                  }
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
