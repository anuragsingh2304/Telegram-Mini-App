"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import Hls from "hls.js"
import { Play, Pause, Volume2, VolumeX, Maximize, Loader2, RotateCcw, Settings } from "lucide-react"

interface HlsPlayerProps {
  src: string
  title?: string
  poster?: string
  // Full quality map from API e.g. { "360p": "...", "480p": "...", "720p": "..." }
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

// Sort quality labels low → high
const QUALITY_ORDER = ["240p", "360p", "480p", "720p", "1080p", "4K"]
function sortQualities(keys: string[]): string[] {
  return [...keys].sort((a, b) => {
    const ia = QUALITY_ORDER.indexOf(a)
    const ib = QUALITY_ORDER.indexOf(b)
    if (ia !== -1 && ib !== -1) return ia - ib
    return parseInt(a) - parseInt(b)
  })
}

export function HlsPlayer({ src, title, poster, qualityMap = {}, defaultQuality, onQualityChange }: HlsPlayerProps) {
  const videoRef       = useRef<HTMLVideoElement>(null)
  const hlsRef         = useRef<Hls | null>(null)
  const controlsTimer  = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [playing,        setPlaying]        = useState(false)
  const [muted,          setMuted]          = useState(false)
  const [progress,       setProgress]       = useState(0)
  const [duration,       setDuration]       = useState(0)
  const [buffered,       setBuffered]       = useState(0)
  const [loading,        setLoading]        = useState(true)
  const [error,          setError]          = useState<string | null>(null)
  const [showControls,   setShowControls]   = useState(true)
  const [showQuality,    setShowQuality]    = useState(false)
  const [activeSrc,      setActiveSrc]      = useState(src)
  const [activeQuality,  setActiveQuality]  = useState(defaultQuality ?? "")

  const qualities = sortQualities(Object.keys(qualityMap))

  // ── Auto-hide controls ────────────────────────────────────────────────────
  const resetControlsTimer = useCallback(() => {
    setShowControls(true)
    if (controlsTimer.current) clearTimeout(controlsTimer.current)
    controlsTimer.current = setTimeout(() => setShowControls(false), 3500)
  }, [])

  // ── Load / reload source ──────────────────────────────────────────────────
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
        // Restore seek position when switching quality
        if (savedTime > 0) video.currentTime = savedTime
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
      // Safari native HLS
      video.src = activeSrc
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
  }, [activeSrc])

  // ── Video events ──────────────────────────────────────────────────────────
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
    if (playing) v.pause()
    else v.play().catch(() => {})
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
    if (v.requestFullscreen) v.requestFullscreen()
    else if ((v as unknown as { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen) {
      (v as unknown as { webkitEnterFullscreen: () => void }).webkitEnterFullscreen()
    }
    resetControlsTimer()
  }

  const switchQuality = (q: string) => {
    const url = qualityMap[q]
    if (!url) return
    setActiveQuality(q)
    setShowQuality(false)
    setActiveSrc(url)
    onQualityChange?.(q, url)
    resetControlsTimer()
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
      onMouseMove={resetControlsTimer}
      onTouchStart={resetControlsTimer}
    >
      <div className="relative w-full aspect-video bg-black">
        {/* Video element */}
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          poster={poster}
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
        />

        {/* Loading spinner */}
        {loading && !error && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
            <Loader2 className="w-10 h-10 text-white animate-spin opacity-80" />
          </div>
        )}

        {/* Error state */}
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

        {/* Quality selector popup */}
        {showQuality && qualities.length > 1 && (
          <div className="absolute bottom-16 right-3 z-30 bg-[#1a1a2e]/95 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl">
            <p className="text-[10px] text-white/40 uppercase tracking-widest px-3 pt-2 pb-1">Quality</p>
            {qualities.map((q) => (
              <button
                key={q}
                onClick={() => switchQuality(q)}
                className={`w-full px-4 py-2 text-sm text-left transition-colors flex items-center justify-between gap-6 ${
                  activeQuality === q
                    ? "bg-violet-600 text-white"
                    : "text-white/80 hover:bg-white/10"
                }`}
              >
                {q}
                {activeQuality === q && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Tap to play/pause */}
        {!error && (
          <button
            onClick={() => { setShowQuality(false); togglePlay() }}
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
            <div className="relative px-3 pb-3 pt-8 space-y-2">
              {title && (
                <p className="text-white/90 text-xs font-medium truncate drop-shadow">{title}</p>
              )}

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
                <button onClick={togglePlay} className="text-white" aria-label={playing ? "Pause" : "Play"}>
                  {playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                </button>
                <button onClick={toggleMute} className="text-white" aria-label={muted ? "Unmute" : "Mute"}>
                  {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <span className="text-white/60 text-xs flex-1 tabular-nums">
                  {fmt(currentTime)} / {fmt(duration)}
                </span>

                {/* Quality button — only shown when multiple qualities exist */}
                {qualities.length > 1 && (
                  <button
                    onClick={(e) => { e.stopPropagation(); setShowQuality((v) => !v); resetControlsTimer() }}
                    className={`flex items-center gap-1 text-xs px-1.5 py-0.5 rounded transition-colors ${
                      showQuality ? "text-violet-300 bg-violet-500/20" : "text-white/70"
                    }`}
                    aria-label="Quality"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    {activeQuality || "Quality"}
                  </button>
                )}

                <button onClick={fullscreen} className="text-white" aria-label="Fullscreen">
                  <Maximize className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
