"use client"

import { motion } from "framer-motion"
import { MiniAppHeader } from "@/components/mini-app-header"
import { VideoCard } from "@/components/video-card"
import { ChannelCard } from "@/components/channel-card"
import { mockVideos, mockChannels } from "@/lib/mock-data"
import { TrendingUp, Clock, Flame } from "lucide-react"
import { useState } from "react"

const categories = [
  { id: "all", label: "All", icon: Flame },
  { id: "trending", label: "Trending", icon: TrendingUp },
  { id: "recent", label: "Recent", icon: Clock },
]

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState("all")

  return (
    <div className="min-h-screen bg-background tg-viewport">
      <MiniAppHeader />
      
      <main className="p-2 space-y-4 safe-bottom">
        {/* Categories */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 -mx-2 px-2 scrollbar-hide">
          {categories.map((cat) => (
            <motion.button
              key={cat.id}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-medium whitespace-nowrap transition-colors ${
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground violet-glow-sm"
                  : "bg-card border border-border/50 text-muted-foreground hover:text-foreground"
              }`}
              onClick={() => setActiveCategory(cat.id)}
              whileTap={{ scale: 0.95 }}
            >
              <cat.icon className="w-3.5 h-3.5" />
              {cat.label}
            </motion.button>
          ))}
        </div>

        {/* Featured Video */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-primary" />
              Featured
            </h2>
          </div>
          <VideoCard {...mockVideos[4]} />
        </motion.section>

        {/* Popular Channels */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="text-sm font-semibold text-foreground mb-2">Popular Channels</h2>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-2 px-2">
            {mockChannels.map((channel) => (
              <motion.div
                key={channel.id}
                className="flex-shrink-0 w-28"
                whileHover={{ scale: 1.02 }}
              >
                <div className="flex flex-col items-center p-2 rounded-sm bg-card border border-border/50 hover:border-primary/30 transition-colors">
                  <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-primary/30 mb-1.5">
                    <img
                      src={channel.avatar}
                      alt={channel.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-medium text-foreground text-center truncate w-full">
                    {channel.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {(channel.subscribers / 1000000).toFixed(1)}M
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Trending Videos */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-primary" />
            Trending Now
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {mockVideos.slice(0, 4).map((video, index) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 + index * 0.1 }}
              >
                <VideoCard {...video} variant="compact" />
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* Recent Videos */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            Recently Uploaded
          </h2>
          <div className="space-y-2">
            {mockVideos.slice(4).map((video, index) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
              >
                <VideoCard {...video} variant="horizontal" />
              </motion.div>
            ))}
          </div>
        </motion.section>
      </main>
    </div>
  )
}
