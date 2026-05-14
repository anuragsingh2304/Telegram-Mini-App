"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import Image from "next/image"
import { GlowButton } from "@/components/glow-button"
import { mockChannels, formatViews } from "@/lib/mock-data"
import {
  Search,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Users,
  Video,
  ExternalLink
} from "lucide-react"

export default function ChannelsPage() {
  const [searchQuery, setSearchQuery] = useState("")

  const filteredChannels = mockChannels.filter(channel =>
    channel.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="p-2 space-y-3">
      {/* Header Actions */}
      <motion.div
        className="flex flex-col sm:flex-row gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search channels..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
        </div>
        <GlowButton size="sm">
          <Plus className="w-4 h-4" />
          Add Channel
        </GlowButton>
      </motion.div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredChannels.map((channel, index) => (
          <motion.div
            key={channel.id}
            className="rounded-sm bg-card border border-border/50 overflow-hidden hover:border-primary/30 transition-colors group"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            {/* Banner */}
            <div className="relative h-20">
              <Image
                src={channel.banner}
                alt={`${channel.name} banner`}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
              
              {/* Actions */}
              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="flex gap-1">
                  <button className="p-1 bg-card/80 rounded-sm hover:bg-card transition-colors">
                    <Edit className="w-3 h-3 text-foreground" />
                  </button>
                  <button className="p-1 bg-card/80 rounded-sm hover:bg-card transition-colors">
                    <Trash2 className="w-3 h-3 text-destructive" />
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-2 -mt-6 relative">
              <div className="flex items-end gap-2 mb-2">
                <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-card">
                  <Image
                    src={channel.avatar}
                    alt={channel.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-foreground truncate">{channel.name}</h3>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-2 mb-2">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Users className="w-3 h-3" />
                  </div>
                  <p className="text-xs font-medium text-foreground">{formatViews(channel.subscribers)}</p>
                  <p className="text-[9px] text-muted-foreground">Subs</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Video className="w-3 h-3" />
                  </div>
                  <p className="text-xs font-medium text-foreground">{channel.videos}</p>
                  <p className="text-[9px] text-muted-foreground">Videos</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Eye className="w-3 h-3" />
                  </div>
                  <p className="text-xs font-medium text-foreground">{formatViews(channel.totalViews)}</p>
                  <p className="text-[9px] text-muted-foreground">Views</p>
                </div>
              </div>

              {/* Description */}
              <p className="text-[10px] text-muted-foreground line-clamp-2 mb-2">
                {channel.description}
              </p>

              {/* Actions */}
              <div className="flex gap-2">
                <GlowButton variant="outline" size="sm" className="flex-1">
                  <Eye className="w-3.5 h-3.5" />
                  View
                </GlowButton>
                <GlowButton variant="outline" size="sm" className="flex-1">
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open
                </GlowButton>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {filteredChannels.length === 0 && (
        <motion.div
          className="p-8 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Users className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No channels found</p>
          <p className="text-xs text-muted-foreground mt-1">Try adjusting your search</p>
        </motion.div>
      )}
    </div>
  )
}
