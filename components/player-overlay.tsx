"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Play, Pause, Volume2, VolumeX, Maximize, Settings } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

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
  className
}: PlayerOverlayProps) {
  const [showControls, setShowControls] = useState(true)

  return (
    <div
      className={cn("absolute inset-0 z-10", className)}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      onClick={onPlayPause}
    >
      {/* Center Play Button */}
      <AnimatePresence>
        {!isPlaying && (
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-background/30 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.button
              className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center violet-glow"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                onPlayPause()
              }}
            >
              <Play className="w-7 h-7 text-primary-foreground ml-1" fill="currentColor" />
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Controls */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-background/90 to-transparent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Progress Bar */}
            <div
              className="w-full h-1 bg-muted/50 rounded-full mb-2 cursor-pointer group"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const percent = (e.clientX - rect.left) / rect.width
                onSeek(percent * 100)
              }}
            >
              <motion.div
                className="h-full bg-primary rounded-full relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-primary rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
              </motion.div>
            </div>

            {/* Controls Row */}
            <div className="flex items-center gap-2">
              <button
                className="p-1 hover:bg-accent/50 rounded-sm transition-colors"
                onClick={onPlayPause}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 text-foreground" />
                ) : (
                  <Play className="w-4 h-4 text-foreground" fill="currentColor" />
                )}
              </button>

              <button
                className="p-1 hover:bg-accent/50 rounded-sm transition-colors"
                onClick={onMuteToggle}
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-foreground" />
                ) : (
                  <Volume2 className="w-4 h-4 text-foreground" />
                )}
              </button>

              <span className="text-[10px] text-muted-foreground">
                {currentTime} / {duration}
              </span>

              <div className="flex-1" />

              <button className="p-1 hover:bg-accent/50 rounded-sm transition-colors">
                <Settings className="w-4 h-4 text-foreground" />
              </button>

              <button
                className="p-1 hover:bg-accent/50 rounded-sm transition-colors"
                onClick={onFullscreen}
              >
                <Maximize className="w-4 h-4 text-foreground" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
