"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface AnalyticsCardProps {
  title: string
  value: string | number
  change?: string
  changeType?: "positive" | "negative" | "neutral"
  icon: LucideIcon
  className?: string
}

export function AnalyticsCard({
  title,
  value,
  change,
  changeType = "neutral",
  icon: Icon,
  className
}: AnalyticsCardProps) {
  return (
    <motion.div
      className={cn(
        "p-2 rounded-sm bg-card border border-border/50 hover:border-primary/30 transition-colors violet-glow-sm",
        className
      )}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.01 }}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider truncate">
            {title}
          </p>
          <p className="text-lg font-bold text-foreground mt-0.5 truncate">
            {value}
          </p>
          {change && (
            <p className={cn(
              "text-[10px] mt-0.5",
              changeType === "positive" && "text-green-500",
              changeType === "negative" && "text-red-500",
              changeType === "neutral" && "text-muted-foreground"
            )}>
              {change}
            </p>
          )}
        </div>
        <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Icon className="w-4 h-4 text-primary" />
        </div>
      </div>
    </motion.div>
  )
}

export function AnalyticsCardSkeleton() {
  return (
    <div className="p-2 rounded-sm bg-card border border-border/50">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-2">
          <div className="h-2 w-16 skeleton-shimmer rounded-sm" />
          <div className="h-5 w-24 skeleton-shimmer rounded-sm" />
          <div className="h-2 w-12 skeleton-shimmer rounded-sm" />
        </div>
        <div className="w-8 h-8 rounded-sm skeleton-shimmer" />
      </div>
    </div>
  )
}
