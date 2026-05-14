"use client"

import { motion } from "framer-motion"
import { use, useState } from "react"
import Image from "next/image"
import { MiniAppHeader } from "@/components/mini-app-header"
import { VideoCard } from "@/components/video-card"
import { GlowButton } from "@/components/glow-button"
import { mockVideos, mockChannels, formatViews } from "@/lib/mock-data"
import { Bell, Video, Eye, Calendar, Grid3X3, List } from "lucide-react"

export default function ChannelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const channel = mockChannels.find(c => c.id === id) || mockChannels[0]
  const channelVideos = mockVideos.filter(v => v.channelId === channel.id)
  
  const [isSubscribed, setIsSubscribed] = useState(false)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [activeTab, setActiveTab] = useState("videos")

  const tabs = [
    { id: "videos", label: "Videos", count: channel.videos },
    { id: "about", label: "About" },
  ]

  return (
    <div className="min-h-screen bg-background tg-viewport">
      <MiniAppHeader showBack />
      
      <main className="safe-bottom">
        {/* Banner */}
        <div className="relative h-24 sm:h-32">
          <Image
            src={channel.banner}
            alt={`${channel.name} banner`}
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-transparent" />
        </div>

        {/* Channel Info */}
        <div className="px-2 -mt-8 relative z-10">
          <motion.div
            className="flex items-end gap-3"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="relative w-16 h-16 rounded-full overflow-hidden border-4 border-background violet-glow">
              <Image
                src={channel.avatar}
                alt={channel.name}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <h1 className="text-base font-bold text-foreground truncate">{channel.name}</h1>
              <p className="text-xs text-muted-foreground">
                {formatViews(channel.subscribers)} subscribers
              </p>
            </div>
          </motion.div>

          {/* Subscribe Button */}
          <motion.div
            className="mt-3 flex gap-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <GlowButton
              className="flex-1"
              variant={isSubscribed ? "outline" : "default"}
              onClick={() => setIsSubscribed(!isSubscribed)}
            >
              {isSubscribed ? (
                <>
                  <Bell className="w-4 h-4" />
                  Subscribed
                </>
              ) : (
                "Subscribe"
              )}
            </GlowButton>
          </motion.div>

          {/* Stats */}
          <motion.div
            className="mt-3 grid grid-cols-3 gap-2"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className="p-2 rounded-sm bg-card border border-border/50 text-center">
              <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                <Video className="w-3.5 h-3.5" />
              </div>
              <p className="text-sm font-bold text-foreground">{channel.videos}</p>
              <p className="text-[10px] text-muted-foreground">Videos</p>
            </div>
            <div className="p-2 rounded-sm bg-card border border-border/50 text-center">
              <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                <Eye className="w-3.5 h-3.5" />
              </div>
              <p className="text-sm font-bold text-foreground">{formatViews(channel.totalViews)}</p>
              <p className="text-[10px] text-muted-foreground">Views</p>
            </div>
            <div className="p-2 rounded-sm bg-card border border-border/50 text-center">
              <div className="flex items-center justify-center gap-1 text-primary mb-0.5">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <p className="text-sm font-bold text-foreground">
                {new Date(channel.joinDate).getFullYear()}
              </p>
              <p className="text-[10px] text-muted-foreground">Joined</p>
            </div>
          </motion.div>

          {/* Tabs */}
          <motion.div
            className="mt-3 flex gap-1 border-b border-border/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium transition-colors relative ${
                  activeTab === tab.id
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {tab.count && (
                  <span className="text-[10px] text-muted-foreground">({tab.count})</span>
                )}
                {activeTab === tab.id && (
                  <motion.div
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                    layoutId="channelTab"
                  />
                )}
              </button>
            ))}
          </motion.div>
        </div>

        {/* Content */}
        <div className="p-2 mt-2">
          {activeTab === "videos" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {/* View Toggle */}
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-muted-foreground">
                  {channelVideos.length} videos
                </p>
                <div className="flex gap-1">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-sm transition-colors ${
                      viewMode === "grid"
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-sm transition-colors ${
                      viewMode === "list"
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Videos */}
              {viewMode === "grid" ? (
                <div className="grid grid-cols-2 gap-2">
                  {channelVideos.map((video, index) => (
                    <motion.div
                      key={video.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4 + index * 0.1 }}
                    >
                      <VideoCard {...video} variant="compact" />
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {channelVideos.map((video, index) => (
                    <motion.div
                      key={video.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.4 + index * 0.1 }}
                    >
                      <VideoCard {...video} variant="horizontal" />
                    </motion.div>
                  ))}
                </div>
              )}

              {channelVideos.length === 0 && (
                <div className="p-8 text-center">
                  <Video className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">No videos yet</p>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === "about" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="space-y-3"
            >
              <div className="p-2 rounded-sm bg-card border border-border/50">
                <h3 className="text-xs font-medium text-foreground mb-1.5">Description</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {channel.description}
                </p>
              </div>

              <div className="p-2 rounded-sm bg-card border border-border/50">
                <h3 className="text-xs font-medium text-foreground mb-1.5">Stats</h3>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Joined</span>
                    <span className="text-foreground">{new Date(channel.joinDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Total Views</span>
                    <span className="text-foreground">{formatViews(channel.totalViews)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Subscribers</span>
                    <span className="text-foreground">{formatViews(channel.subscribers)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  )
}
