"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, X, Check } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCallback, useEffect, useRef, useState } from "react"

interface PlayerOverlayProps {
  isPlaying: boolean
  isMuted: boolean
  progress: number
  duration: string
  currentTime: string
  onPlayPause: () => void
  onMuteToggle: () => void
  onSeek: (progress: number) => void
  onFullscreen: () => void
  className?: string
}

const QUALITY_OPTIONS = ["Auto", "1080p", "720p", "480p", "360p"]
const SPEED_OPTIONS   = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function PlayerOverlay({
  isPlaying,
  isMuted,
  progress,
  duration,
  currentTime,
  onPlayPause,
  onMuteToggle,
  onSeek,
  onFullscreen,
  className,
}: PlayerOverlayProps) {
  const [showControls, setShowControls] = useState(true)
  const [showSettings, setShowSettings]  = useState(false)
  const [quality, setQuality]             = useState("Auto")
  const [speed, setSpeed]                 = useState(1)
  const [settingsTab, setSettingsTab]     = useState<"main" | "quality" | "speed">("main")
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Progress bar drag-to-seek
  const barRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)

  const seekFromEvent = useCallback(
    (clientX: number) => {
      if (!barRef.current) return
      const rect = barRef.current.getBoundingClientRect()
      const pct  = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
      onSeek(pct * 100)
    },
    [onSeek],
  )

  const onBarPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation()
    dragging.current = true
    barRef.current?.setPointerCapture(e.pointerId)
    seekFromEvent(e.clientX)
  }
  const onBarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return
    seekFromEvent(e.clientX)
  }
  const onBarPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = false
    barRef.current?.releasePointerCapture(e.pointerId)
  }

  // Auto-hide controls when playing
  const resetHideTimer = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
    setShowControls(true)
    hideTimer.current = setTimeout(() => {
      if (isPlaying) setShowControls(false)
    }, 3000)
  }, [isPlaying])

  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true)
      if (hideTimer.current) clearTimeout(hideTimer.current)
    } else {
      resetHideTimer()
    }
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current) }
  }, [isPlaying, resetHideTimer])

  const handleOverlayClick = () => {
    if (showSettings) { setShowSettings(false); return }
    onPlayPause()
    resetHideTimer()
  }

  return (
    <div
      className={cn("absolute inset-0 z-10 select-none", className)}
      onPointerMove={resetHideTimer}
      onClick={handleOverlayClick}
    >
      {/* Centre play/pause flash */}
      <AnimatePresence>
        {!isPlaying && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <motion.button
              className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center violet-glow"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.93 }}
              onClick={(e) => { e.stopPropagation(); onPlayPause() }}
            >
              <Play className="w-7 h-7 text-primary-foreground ml-1" fill="currentColor" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            className="absolute bottom-14 right-2 w-52 bg-background/95 border border-border/60 rounded-sm shadow-2xl z-20 overflow-hidden"
            style={{ boxShadow: "0 8px 32px rgba(0,0,0,0.6)" }}
            initial={{ opacity: 0, scale: 0.92, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 8 }}
            transition={{ duration: 0.12 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/40">
              <button
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40"
                onClick={() => setSettingsTab("main")}
                disabled={settingsTab === "main"}
              >
                ← Back
              </button>
              <span className="text-xs font-semibold text-foreground capitalize">
                {settingsTab === "main" ? "Settings" : settingsTab}
              </span>
              <button onClick={() => setShowSettings(false)} className="p-0.5 hover:text-foreground text-muted-foreground transition-colors">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Main menu */}
            {settingsTab === "main" && (
              <div className="py-1">
                <button
                  className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent/60 transition-colors text-left"
                  onClick={() => setSettingsTab("quality")}
                >
                  <span className="text-xs text-foreground">Quality</span>
                  <span className="text-[10px] text-muted-foreground">{quality} ›</span>
                </button>
                <button
                  className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent/60 transition-colors text-left"
                  onClick={() => setSettingsTab("speed")}
                >
                  <span className="text-xs text-foreground">Playback Speed</span>
                  <span className="text-[10px] text-muted-foreground">{speed === 1 ? "Normal" : `${speed}x`} ›</span>
                </button>
              </div>
            )}

            {/* Quality submenu */}
            {settingsTab === "quality" && (
              <div className="py-1">
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q}
                    className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent/60 transition-colors"
                    onClick={() => { setQuality(q); setSettingsTab("main") }}
                  >
                    <span className="text-xs text-foreground">{q}</span>
                    {quality === q && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>
                ))}
              </div>
            )}

            {/* Speed submenu */}
            {settingsTab === "speed" && (
              <div className="py-1">
                {SPEED_OPTIONS.map((s) => (
                  <button
                    key={s}
                    className="w-full flex items-center justify-between px-3 py-2 hover:bg-accent/60 transition-colors"
                    onClick={() => { setSpeed(s); setSettingsTab("main") }}
                  >
                    <span className="text-xs text-foreground">{s === 1 ? "Normal" : `${s}x`}</span>
                    {speed === s && <Check className="w-3.5 h-3.5 text-primary" />}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom controls */}
      <AnimatePresence>
        {(showControls || !isPlaying) && (
          <motion.div
            className="absolute bottom-0 left-0 right-0 px-2 pt-6 pb-2 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Progress bar — touch/drag friendly */}
            <div
              ref={barRef}
              className="w-full h-4 flex items-center cursor-pointer mb-1 group"
              onPointerDown={onBarPointerDown}
              onPointerMove={onBarPointerMove}
              onPointerUp={onBarPointerUp}
              onClick={(e) => {
                e.stopPropagation()
                seekFromEvent(e.clientX)
              }}
            >
              <div className="relative w-full h-1 group-hover:h-1.5 transition-all duration-150 bg-white/25 rounded-full">
                <div
                  className="absolute left-0 top-0 h-full bg-primary rounded-full"
                  style={{ width: `${progress}%` }}
                />
                {/* Drag thumb */}
                <div
                  className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ left: `calc(${progress}% - 6px)` }}
                />
              </div>
            </div>

            {/* Controls row */}
            <div className="flex items-center gap-1">
              <button
                className="p-1.5 hover:bg-white/10 rounded-sm transition-colors"
                onClick={(e) => { e.stopPropagation(); onPlayPause() }}
              >
                {isPlaying
                  ? <Pause className="w-4 h-4 text-white" />
                  : <Play className="w-4 h-4 text-white" fill="currentColor" />}
              </button>

              <button
                className="p-1.5 hover:bg-white/10 rounded-sm transition-colors"
                onClick={(e) => { e.stopPropagation(); onMuteToggle() }}
              >
                {isMuted
                  ? <VolumeX className="w-4 h-4 text-white" />
                  : <Volume2 className="w-4 h-4 text-white" />}
              </button>

              <span className="text-[10px] text-white/80 font-mono tabular-nums ml-0.5">
                {currentTime} / {duration}
              </span>

              <div className="flex-1" />

              <button
                className="p-1.5 hover:bg-white/10 rounded-sm transition-colors"
                onClick={(e) => {
                  e.stopPropagation()
                  setSettingsTab("main")
                  setShowSettings(v => !v)
                }}
              >
                <Settings className="w-4 h-4 text-white" />
              </button>

              <button
                className="p-1.5 hover:bg-white/10 rounded-sm transition-colors"
                onClick={(e) => { e.stopPropagation(); onFullscreen() }}
              >
                <Maximize className="w-4 h-4 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
