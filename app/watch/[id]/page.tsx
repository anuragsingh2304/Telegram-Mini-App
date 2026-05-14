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
  Bookmark
} from "lucide-react"

export default function WatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const video = mockVideos.find(v => v.id === id) || mockVideos[0]
  const relatedVideos = mockVideos.filter(v => v.channelId === video.channelId && v.id !== video.id)
  
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [progress, setProgress] = useState(0)
  const [showDescription, setShowDescription] = useState(false)
  const [showRewardModal, setShowRewardModal] = useState(true)
  const [isLiked, setIsLiked] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [isSubscribed, setIsSubscribed] = useState(false)

  const handleWatchAd = () => {
    setShowRewardModal(false)
    setIsPlaying(true)
    // Simulate video progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setIsPlaying(false)
          return 100
        }
        return prev + 0.5
      })
    }, 100)
  }

  return (
    <div className="min-h-screen bg-background tg-viewport">
      <MiniAppHeader showBack title={video.channelName} />
      
      <main className="safe-bottom">
        {/* Video Player */}
        <div className="relative aspect-video bg-muted/30 border-b border-primary/20 violet-glow-sm">
          <Image
            src={video.thumbnail}
            alt={video.title}
            fill
            className="object-cover"
          />
          <PlayerOverlay
            isPlaying={isPlaying}
            isMuted={isMuted}
            progress={progress}
            duration={video.duration}
            currentTime={`${Math.floor(progress * 0.12)}:${String(Math.floor((progress * 0.12 % 1) * 60)).padStart(2, "0")}`}
            onPlayPause={() => !showRewardModal && setIsPlaying(!isPlaying)}
            onMuteToggle={() => setIsMuted(!isMuted)}
            onSeek={(p) => setProgress(p)}
            onFullscreen={() => {}}
          />
        </div>

        {/* Video Details */}
        <div className="p-2 space-y-3">
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="text-sm font-semibold text-foreground leading-tight">
              {video.title}
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              {formatViews(video.views)} views • {formatDate(video.uploadDate)}
            </p>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            className="flex items-center gap-2 overflow-x-auto pb-1"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlowButton
              variant={isLiked ? "default" : "outline"}
              size="sm"
              onClick={() => setIsLiked(!isLiked)}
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
              onClick={() => setIsSaved(!isSaved)}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
              Save
            </GlowButton>

            <GlowButton variant="outline" size="sm">
              <MessageCircle className="w-3.5 h-3.5" />
              Comments
            </GlowButton>
          </motion.div>

          {/* Channel Info */}
          <motion.div
            className="flex items-center gap-2 p-2 rounded-sm bg-card border border-border/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-primary/30">
              <Image
                src={video.channelAvatar}
                alt={video.channelName}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{video.channelName}</p>
              <p className="text-[10px] text-muted-foreground">1.2M subscribers</p>
            </div>
            <GlowButton
              variant={isSubscribed ? "outline" : "default"}
              size="sm"
              onClick={() => setIsSubscribed(!isSubscribed)}
            >
              {isSubscribed ? (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  Subscribed
                </>
              ) : (
                "Subscribe"
              )}
            </GlowButton>
          </motion.div>

          {/* Description */}
          <motion.div
            className="rounded-sm bg-card/50 border border-border/30"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <button
              className="w-full p-2 flex items-center justify-between text-left"
              onClick={() => setShowDescription(!showDescription)}
            >
              <span className="text-xs font-medium text-foreground">Description</span>
              {showDescription ? (
                <ChevronUp className="w-4 h-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="w-4 h-4 text-muted-foreground" />
              )}
            </button>
            <AnimatePresence>
              {showDescription && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="px-2 pb-2">
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {video.description}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {video.tags.map((tag) => (
                        <span
                          key={tag}
                          className="px-1.5 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Related Videos */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <h2 className="text-sm font-semibold text-foreground mb-2">
              More from {video.channelName}
            </h2>
            <div className="space-y-2">
              {relatedVideos.length > 0 ? (
                relatedVideos.map((v, index) => (
                  <motion.div
                    key={v.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + index * 0.1 }}
                  >
                    <VideoCard {...v} variant="horizontal" />
                  </motion.div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-muted-foreground rounded-sm bg-card/50 border border-border/30">
                  No more videos from this channel
                </div>
              )}
            </div>
          </motion.section>

          {/* More Videos */}
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <h2 className="text-sm font-semibold text-foreground mb-2">You might also like</h2>
            <div className="grid grid-cols-2 gap-2">
              {mockVideos.filter(v => v.id !== video.id).slice(0, 4).map((v, index) => (
                <motion.div
                  key={v.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                >
                  <VideoCard {...v} variant="compact" />
                </motion.div>
              ))}
            </div>
          </motion.section>
        </div>
      </main>

      {/* Reward Modal */}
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
