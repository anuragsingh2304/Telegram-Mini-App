"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { formatViews } from "@/lib/mock-data"

interface ChannelCardProps {
  id: string
  name: string
  avatar: string
  subscribers: number
  videos: number
  variant?: "default" | "compact"
}

export function ChannelCard({
  id,
  name,
  avatar,
  subscribers,
  videos,
  variant = "default"
}: ChannelCardProps) {
  if (variant === "compact") {
    return (
      <Link href={`/channel/${id}`}>
        <motion.div
          className="flex items-center gap-2 p-1.5 rounded-sm hover:bg-accent/50 transition-colors"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-primary/30">
            <Image
              src={avatar}
              alt={name}
              fill
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">{name}</p>
            <p className="text-[10px] text-muted-foreground">
              {formatViews(subscribers)} subscribers
            </p>
          </div>
        </motion.div>
      </Link>
    )
  }

  return (
    <Link href={`/channel/${id}`}>
      <motion.div
        className="p-2 rounded-sm bg-card border border-border/50 hover:border-primary/30 transition-colors violet-glow-sm"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
      >
        <div className="flex items-center gap-2">
          <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-primary/30">
            <Image
              src={avatar}
              alt={name}
              fill
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{name}</p>
            <p className="text-xs text-muted-foreground">
              {formatViews(subscribers)} subscribers • {videos} videos
            </p>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

export function ChannelCardSkeleton({ variant = "default" }: { variant?: "default" | "compact" }) {
  if (variant === "compact") {
    return (
      <div className="flex items-center gap-2 p-1.5">
        <div className="w-8 h-8 rounded-full skeleton-shimmer" />
        <div className="flex-1 space-y-1">
          <div className="h-3 w-24 skeleton-shimmer rounded-sm" />
          <div className="h-2 w-16 skeleton-shimmer rounded-sm" />
        </div>
      </div>
    )
  }

  return (
    <div className="p-2 rounded-sm bg-card border border-border/50">
      <div className="flex items-center gap-2">
        <div className="w-12 h-12 rounded-full skeleton-shimmer" />
        <div className="flex-1 space-y-1.5">
          <div className="h-4 w-32 skeleton-shimmer rounded-sm" />
          <div className="h-3 w-24 skeleton-shimmer rounded-sm" />
        </div>
      </div>
    </div>
  )
}
