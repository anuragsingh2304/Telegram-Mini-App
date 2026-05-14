"use client"

import { motion } from "framer-motion"
import Image from "next/image"
import Link from "next/link"
import { formatViews, formatDate } from "@/lib/mock-data"

interface VideoCardProps {
  id: string
  title: string
  thumbnail: string
  duration: string
  views: number
  uploadDate: string
  channelName: string
  channelAvatar: string
  variant?: "default" | "compact" | "horizontal"
}

export function VideoCard({
  id,
  title,
  thumbnail,
  duration,
  views,
  uploadDate,
  channelName,
  channelAvatar,
  variant = "default"
}: VideoCardProps) {
  if (variant === "horizontal") {
    return (
      <Link href={`/watch/${id}`}>
        <motion.div
          className="flex gap-2 p-2 rounded-sm bg-card/50 border border-border/50 hover:border-primary/30 transition-colors"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
        >
          <div className="relative w-32 h-20 flex-shrink-0 rounded-sm overflow-hidden">
            <Image
              src={thumbnail}
              alt={title}
              fill
              className="object-cover"
            />
            <div className="absolute bottom-1 right-1 bg-background/90 text-foreground text-[10px] font-medium px-1 py-0.5 rounded-sm">
              {duration}
            </div>
          </div>
          <div className="flex-1 min-w-0 py-0.5">
            <h4 className="text-xs font-medium text-foreground line-clamp-2 leading-tight">
              {title}
            </h4>
            <p className="text-[10px] text-muted-foreground mt-1">{channelName}</p>
            <p className="text-[10px] text-muted-foreground">
              {formatViews(views)} views • {formatDate(uploadDate)}
            </p>
          </div>
        </motion.div>
      </Link>
    )
  }

  if (variant === "compact") {
    return (
      <Link href={`/watch/${id}`}>
        <motion.div
          className="group"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="relative aspect-video rounded-sm overflow-hidden violet-glow-sm">
            <Image
              src={thumbnail}
              alt={title}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute bottom-1 right-1 bg-background/90 text-foreground text-[10px] font-medium px-1 py-0.5 rounded-sm">
              {duration}
            </div>
          </div>
          <div className="mt-1.5 px-0.5">
            <h4 className="text-xs font-medium text-foreground line-clamp-2 leading-tight">
              {title}
            </h4>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {formatViews(views)} views
            </p>
          </div>
        </motion.div>
      </Link>
    )
  }

  return (
    <Link href={`/watch/${id}`}>
      <motion.div
        className="group"
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
      >
        <div className="relative aspect-video rounded-sm overflow-hidden border border-primary/20 violet-glow-sm">
          <Image
            src={thumbnail}
            alt={title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute bottom-1 right-1 bg-background/90 text-foreground text-[10px] font-medium px-1.5 py-0.5 rounded-sm">
            {duration}
          </div>
        </div>
        <div className="flex gap-2 mt-2">
          <div className="relative w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border border-primary/30">
            <Image
              src={channelAvatar}
              alt={channelName}
              fill
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-foreground line-clamp-2 leading-tight">
              {title}
            </h4>
            <p className="text-xs text-muted-foreground mt-0.5">{channelName}</p>
            <p className="text-xs text-muted-foreground">
              {formatViews(views)} views • {formatDate(uploadDate)}
            </p>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

export function VideoCardSkeleton({ variant = "default" }: { variant?: "default" | "compact" | "horizontal" }) {
  if (variant === "horizontal") {
    return (
      <div className="flex gap-2 p-2 rounded-sm bg-card/50 border border-border/50">
        <div className="w-32 h-20 flex-shrink-0 rounded-sm skeleton-shimmer" />
        <div className="flex-1 py-0.5 space-y-2">
          <div className="h-3 w-full skeleton-shimmer rounded-sm" />
          <div className="h-3 w-3/4 skeleton-shimmer rounded-sm" />
          <div className="h-2 w-1/2 skeleton-shimmer rounded-sm" />
        </div>
      </div>
    )
  }

  if (variant === "compact") {
    return (
      <div>
        <div className="aspect-video rounded-sm skeleton-shimmer" />
        <div className="mt-1.5 space-y-1">
          <div className="h-3 w-full skeleton-shimmer rounded-sm" />
          <div className="h-2 w-1/2 skeleton-shimmer rounded-sm" />
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="aspect-video rounded-sm skeleton-shimmer" />
      <div className="flex gap-2 mt-2">
        <div className="w-8 h-8 rounded-full skeleton-shimmer flex-shrink-0" />
        <div className="flex-1 space-y-1.5">
          <div className="h-3 w-full skeleton-shimmer rounded-sm" />
          <div className="h-3 w-3/4 skeleton-shimmer rounded-sm" />
          <div className="h-2 w-1/2 skeleton-shimmer rounded-sm" />
        </div>
      </div>
    </div>
  )
}
