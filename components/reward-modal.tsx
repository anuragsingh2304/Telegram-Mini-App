"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Play, Gift, X, Sparkles } from "lucide-react"
import { GlowButton } from "./glow-button"
import { useState, useEffect } from "react"

interface RewardModalProps {
  isOpen: boolean
  onClose: () => void
  onWatchAd: () => void
  onSkip?: () => void
  videoTitle: string
}

export function RewardModal({
  isOpen,
  onClose,
  onWatchAd,
  onSkip,
  videoTitle
}: RewardModalProps) {
  const [isWatchingAd, setIsWatchingAd] = useState(false)
  const [adProgress, setAdProgress] = useState(0)
  const [adComplete, setAdComplete] = useState(false)

  useEffect(() => {
    if (isWatchingAd && adProgress < 100) {
      const timer = setInterval(() => {
        setAdProgress(prev => {
          if (prev >= 100) {
            clearInterval(timer)
            setAdComplete(true)
            return 100
          }
          return prev + 2
        })
      }, 100)
      return () => clearInterval(timer)
    }
  }, [isWatchingAd, adProgress])

  const handleWatchAd = () => {
    setIsWatchingAd(true)
    setAdProgress(0)
  }

  const handleComplete = () => {
    setIsWatchingAd(false)
    setAdProgress(0)
    setAdComplete(false)
    onWatchAd()
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-sm rounded-sm bg-card border border-border/50 violet-glow overflow-hidden"
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-2 border-b border-border/50">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-sm bg-primary/20 flex items-center justify-center">
                  <Gift className="w-3.5 h-3.5 text-primary" />
                </div>
                <span className="text-sm font-medium text-foreground">Unlock Video</span>
              </div>
              <button
                onClick={onClose}
                className="p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>

            {/* Content */}
            <div className="p-3">
              {!isWatchingAd && !adComplete && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center"
                >
                  <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-sm font-medium text-foreground mb-1">
                    Watch a Short Ad
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    Watch a brief ad to unlock &quot;{videoTitle}&quot;
                  </p>
                  <div className="space-y-2">
                    <GlowButton
                      className="w-full"
                      onClick={handleWatchAd}
                    >
                      <Play className="w-4 h-4" />
                      Watch Ad (5s)
                    </GlowButton>
                    {onSkip && (
                      <button
                        onClick={onSkip}
                        className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
                      >
                        Skip for now
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {isWatchingAd && !adComplete && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center"
                >
                  <div className="aspect-video bg-muted/30 rounded-sm mb-3 flex items-center justify-center relative overflow-hidden">
                    <div className="absolute inset-0 skeleton-shimmer" />
                    <span className="relative text-xs text-muted-foreground">Ad Playing...</span>
                  </div>
                  <div className="mb-2">
                    <div className="h-1.5 bg-muted/50 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${adProgress}%` }}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Video unlocks in {Math.ceil((100 - adProgress) / 20)}s
                  </p>
                </motion.div>
              )}

              {adComplete && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center"
                >
                  <motion.div
                    className="w-16 h-16 mx-auto mb-3 rounded-full bg-green-500/20 flex items-center justify-center"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  >
                    <Sparkles className="w-8 h-8 text-green-500" />
                  </motion.div>
                  <h3 className="text-sm font-medium text-foreground mb-1">
                    Video Unlocked!
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">
                    Thank you for watching. Enjoy your video!
                  </p>
                  <GlowButton
                    className="w-full"
                    onClick={handleComplete}
                  >
                    <Play className="w-4 h-4" />
                    Play Video
                  </GlowButton>
                </motion.div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
