"use client"

import { motion, AnimatePresence } from "framer-motion"
import { use, useState } from "react"
import Image from "next/image"
import { MiniAppHeader } from "@/components/mini-app-header"
import { VideoCard } from "@/components/video-card"
import { PlayerOverlay } from "@/components/player-overlay"
import { RewardModal } from "@/components/reward-modal"
import { GlowButton } from "@/components/glow-button"
import { mockVideos, formatViews, formatDate } from "@/lib/mock-data"
import {
  ThumbsUp,
  Share2,
  Bell,
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Bookmark,
} from "lucide-react"

export default function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const video = mockVideos.find(v => v.id === id) || mockVideos[0]

  // All other videos except the current one — shown in grid-cols-2
  const otherVideos = mockVideos.filter(v => v.id !== video.id)

  const [isPlaying, setIsPlaying]         = useState(false)
  const [isMuted, setIsMuted]             = useState(false)
  const [progress, setProgress]           = useState(0)
  const [showDescription, setShowDescription] = useState(false)
  const [showRewardModal, setShowRewardModal] = useState(true)
  const [isLiked, setIsLiked]             = useState(false)
  const [isSaved, setIsSaved]             = useState(false)
  const [isSubscribed, setIsSubscribed]   = useState(false)

  const handleWatchAd = () => {
    setShowRewardModal(false)
    setIsPlaying(true)
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) { clearInterval(interval); setIsPlaying(false); return 100 }
        return prev + 0.5
      })
    }, 100)
  }

  const currentTime = (() => {
    // Approximate currentTime from progress (0–100) and a mock 12-min video
    const totalSec = 720
    const sec = Math.floor((progress / 100) * totalSec)
    const m = Math.floor(sec / 60)
    const s = String(sec % 60).padStart(2, "0")
    return `${m}:${s}`
  })()

  return (
    <div className="min-h-screen bg-background tg-viewport">
      <MiniAppHeader showBack title={video.channelName} />

      <main className="safe-bottom">
        {/* ── Video Player — zero outer padding ── */}
        <div className="relative aspect-video bg-black">
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            className="object-cover"
            priority
          />
          <PlayerOverlay
            isPlaying={isPlaying}
            isMuted={isMuted}
            progress={progress}
            duration={video.duration}
            currentTime={currentTime}
            onPlayPause={() => !showRewardModal && setIsPlaying(p => !p)}
            onMuteToggle={() => setIsMuted(m => !m)}
            onSeek={setProgress}
            onFullscreen={() => {}}
          />
        </div>

        {/* ── Video details ── */}
        <div className="p-2 space-y-2.5">

          {/* Title + meta */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-sm font-semibold text-foreground leading-snug">{video.title}</h1>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {formatViews(video.views)} views · {formatDate(video.uploadDate)}
            </p>
          </motion.div>

          {/* Action buttons */}
          <motion.div
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
          >
            <GlowButton
              variant={isLiked ? "default" : "outline"}
              size="sm"
              onClick={() => setIsLiked(l => !l)}
            >
              <ThumbsUp className="w-3.5 h-3.5" fill={isLiked ? "currentColor" : "none"} />
              {formatViews(video.likes + (isLiked ? 1 : 0))}
            </GlowButton>

            <GlowButton variant="outline" size="sm">
              <Share2 className="w-3.5 h-3.5" />
              Share
            </GlowButton>

            <GlowButton
              variant={isSaved ? "default" : "outline"}
              size="sm"
              onClick={() => setIsSaved(s => !s)}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
              Save
            </GlowButton>

            <GlowButton variant="outline" size="sm">
              <MessageCircle className="w-3.5 h-3.5" />
              Comments
            </GlowButton>
          </motion.div>

          {/* Channel info */}
          <motion.div
            className="flex items-center gap-2 p-2 rounded-sm bg-card border border-border/50"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.14 }}
          >
            <div className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-primary/30 shrink-0">
              <Image src={video.channelAvatar} alt={video.channelName} fill className="object-cover" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{video.channelName}</p>
              <p className="text-[10px] text-muted-foreground">1.2M subscribers</p>
            </div>
            <GlowButton
              variant={isSubscribed ? "outline" : "default"}
              size="sm"
              onClick={() => setIsSubscribed(s => !s)}
            >
              {isSubscribed ? <><Bell className="w-3.5 h-3.5" /> Subscribed</> : "Subscribe"}
            </GlowButton>
          </motion.div>

          {/* Description accordion */}
          <motion.div
            className="rounded-sm bg-card/50 border border-border/30"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <button
              className="w-full p-2 flex items-center justify-between text-left"
              onClick={() => setShowDescription(d => !d)}
            >
              <span className="text-xs font-medium text-foreground">Description</span>
              {showDescription
                ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>
            <AnimatePresence initial={false}>
              {showDescription && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-2 pb-2 space-y-2">
                    <p className="text-xs text-muted-foreground leading-relaxed">{video.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {video.tags.map(tag => (
                        <span key={tag} className="px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* ── More Videos — grid-cols-2 ── */}
          {otherVideos.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
            >
              <h2 className="text-xs font-semibold text-foreground mb-2">More Videos</h2>
              <div className="grid grid-cols-2 gap-2">
                {otherVideos.map((v, i) => (
                  <motion.div
                    key={v.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 + i * 0.05 }}
                  >
                    <VideoCard {...v} variant="compact" />
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </main>

      <RewardModal
        isOpen={showRewardModal}
        onClose={() => setShowRewardModal(false)}
        onWatchAd={handleWatchAd}
        onSkip={() => setShowRewardModal(false)}
        videoTitle={video.title}
      />
    </div>
  )
}
