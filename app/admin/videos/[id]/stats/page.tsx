"use client"

export const dynamic = "force-dynamic"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { createClient } from "@/lib/supabase/client"
import type { Video, Channel } from "@/lib/types/database"
import { GlowButton } from "@/components/glow-button"
import {
  ArrowLeft, Eye, ThumbsUp, Clock, BarChart2, Video as VideoIcon,
  TrendingUp, Users, Play, ExternalLink, Calendar, Tag,
  Loader2, Link2, CheckCircle2
} from "lucide-react"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer
} from "recharts"

type VideoWithChannel = Video & { channels: Channel | null }

// Generate mock daily stats based on total views
function generateDailyStats(totalViews: number, days = 14) {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() - (days - 1 - i))
    const base = Math.floor(totalViews / days)
    const variance = Math.floor(base * 0.6 * Math.random())
    return {
      date: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      views: Math.max(0, base + (Math.random() > 0.5 ? variance : -variance)),
      likes: Math.floor(Math.random() * 80),
      watchTime: Math.floor(Math.random() * 300 + 60),
    }
  })
}

function generateTrafficSources() {
  return [
    { source: "Telegram", value: 48 },
    { source: "Direct", value: 22 },
    { source: "Search", value: 16 },
    { source: "Referral", value: 9 },
    { source: "Other", value: 5 },
  ]
}

function StatCard({ icon, label, value, sub, color = "text-primary" }: {
  icon: React.ReactNode; label: string; value: string | number; sub?: string; color?: string
}) {
  return (
    <motion.div
      className="bg-card border border-border/50 rounded-sm p-2 flex items-start gap-2"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <span className={`mt-0.5 ${color}`}>{icon}</span>
      <div>
        <p className="text-[10px] text-muted-foreground leading-none">{label}</p>
        <p className="text-sm font-semibold text-foreground mt-0.5">{value}</p>
        {sub && <p className="text-[10px] text-muted-foreground mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  )
}

export default function VideoStatsPage() {
  const params = useParams()
  const videoId = params.id as string
  const [video, setVideo] = useState<VideoWithChannel | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<7 | 14 | 30>(14)
  const supabase = createClient()

  const fetchVideo = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from("videos")
      .select("*, channels(*)")
      .eq("id", videoId)
      .single()
    if (!error && data) setVideo(data as VideoWithChannel)
    setLoading(false)
  }, [supabase, videoId])

  useEffect(() => { fetchVideo() }, [fetchVideo])

  const dailyStats = generateDailyStats(video?.views ?? 0, period)
  const trafficSources = generateTrafficSources()
  const avgWatchTime = Math.floor(Math.random() * 240 + 60)
  const retention = Math.floor(Math.random() * 40 + 45)
  const engagementRate = video?.views
    ? ((video.likes / video.views) * 100).toFixed(1)
    : "0.0"

  if (loading) {
    return (
      <div className="p-2 space-y-2">
        <div className="h-8 bg-muted/40 rounded-sm animate-pulse w-40" />
        <div className="h-32 bg-muted/40 rounded-sm animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 bg-muted/40 rounded-sm animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="p-2 flex flex-col items-center justify-center py-20 gap-3">
        <VideoIcon className="w-10 h-10 text-muted-foreground/30" />
        <p className="text-sm text-muted-foreground">Video not found</p>
        <Link href="/admin/videos"><GlowButton size="sm"><ArrowLeft className="w-3.5 h-3.5" />Back</GlowButton></Link>
      </div>
    )
  }

  return (
    <div className="p-2 space-y-2">

      {/* Back + Title */}
      <motion.div
        className="flex items-center gap-2"
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <Link href="/admin/videos">
          <button className="p-1.5 hover:bg-accent rounded-sm transition-colors">
            <ArrowLeft className="w-4 h-4 text-muted-foreground" />
          </button>
        </Link>
        <div className="flex items-center gap-1.5">
          <BarChart2 className="w-4 h-4 text-primary" />
          <span className="text-xs font-semibold text-foreground">Video Stats</span>
        </div>
        <div className="ml-auto flex gap-1">
          <Link href={`/admin/videos/${videoId}/edit`}>
            <GlowButton size="sm" variant="outline">Edit Video</GlowButton>
          </Link>
          {video.video_url && (
            <a href={video.video_url} target="_blank" rel="noopener noreferrer">
              <GlowButton size="sm">
                <Play className="w-3.5 h-3.5" />Watch
              </GlowButton>
            </a>
          )}
        </div>
      </motion.div>

      {/* Video Info Card */}
      <motion.div
        className="bg-card border border-border/50 rounded-sm p-2 flex gap-3"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <div className="relative w-28 h-16 rounded-sm overflow-hidden flex-shrink-0 bg-muted/40">
          {video.thumbnail_url ? (
            <Image src={video.thumbnail_url} alt={video.title} fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <VideoIcon className="w-6 h-6 text-muted-foreground/30" />
            </div>
          )}
          {video.duration && (
            <span className="absolute bottom-0.5 right-0.5 bg-background/90 text-[9px] px-1 rounded-sm font-mono">
              {video.duration}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-sm font-semibold text-foreground leading-tight line-clamp-2">{video.title}</p>
          <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
            {video.channels?.name && (
              <span className="flex items-center gap-1">
                <Users className="w-3 h-3" />{video.channels.name}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {new Date(video.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
            <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm font-medium ${
              video.status === "published" ? "bg-emerald-500/15 text-emerald-400" :
              video.status === "draft" ? "bg-yellow-500/15 text-yellow-400" :
              "bg-muted/40 text-muted-foreground"
            }`}>
              <CheckCircle2 className="w-2.5 h-2.5" />{video.status}
            </span>
          </div>
          {video.tags && video.tags.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap">
              <Tag className="w-3 h-3 text-muted-foreground/50" />
              {video.tags.slice(0, 5).map(t => (
                <span key={t} className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-sm">{t}</span>
              ))}
            </div>
          )}
          {video.video_url && (
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Link2 className="w-3 h-3" />
              <a href={video.video_url} target="_blank" rel="noopener noreferrer" className="truncate max-w-[240px] hover:text-primary transition-colors">
                {video.video_url}
              </a>
              <a href={`https://t.me/share/url?url=${encodeURIComponent(video.video_url)}`} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="w-3 h-3 hover:text-primary transition-colors" />
              </a>
            </div>
          )}
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <StatCard icon={<Eye className="w-4 h-4" />} label="Total Views" value={(video.views ?? 0).toLocaleString()} sub="All time" />
        <StatCard icon={<ThumbsUp className="w-4 h-4" />} label="Total Likes" value={(video.likes ?? 0).toLocaleString()} sub={`${engagementRate}% engagement`} color="text-emerald-400" />
        <StatCard icon={<Clock className="w-4 h-4" />} label="Avg Watch Time" value={`${Math.floor(avgWatchTime / 60)}m ${avgWatchTime % 60}s`} sub={`${retention}% retention`} color="text-blue-400" />
        <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Period Views" value={(dailyStats.reduce((a, d) => a + d.views, 0)).toLocaleString()} sub={`Last ${period} days`} color="text-amber-400" />
      </div>

      {/* Period selector */}
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">Views Trend</span>
        <div className="flex gap-1">
          {([7, 14, 30] as const).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-2 py-1 text-[10px] rounded-sm transition-colors ${
                period === p
                  ? "bg-primary/20 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p}D
            </button>
          ))}
        </div>
      </div>

      {/* Views Chart */}
      <motion.div
        className="bg-card border border-border/50 rounded-sm p-2"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
      >
        <div className="h-44 overflow-x-auto">
          <div style={{ minWidth: `${period * 30}px` }} className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyStats}>
                <defs>
                  <linearGradient id="vg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" opacity={0.4} />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(1)}K` : String(v)} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: "4px", fontSize: "10px", color: "#fafafa" }}
                  labelStyle={{ color: "#a1a1aa" }}
                />
                <Area type="monotone" dataKey="views" stroke="#a855f7" fill="url(#vg)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Likes Chart + Traffic Sources */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">

        {/* Likes bar chart */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <p className="text-xs font-medium text-foreground mb-2">Daily Likes</p>
          <div className="h-36 overflow-x-auto">
            <div style={{ minWidth: `${period * 28}px` }} className="h-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyStats} barSize={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" opacity={0.3} />
                  <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: "4px", fontSize: "10px", color: "#fafafa" }}
                    labelStyle={{ color: "#a1a1aa" }}
                  />
                  <Bar dataKey="likes" fill="#22d3ee" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* Traffic Sources */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-2"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <p className="text-xs font-medium text-foreground mb-2">Traffic Sources</p>
          <div className="space-y-2">
            {trafficSources.map((s, i) => (
              <div key={s.source} className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground">{s.source}</span>
                  <span className="font-medium text-foreground">{s.value}%</span>
                </div>
                <div className="h-1.5 bg-muted/40 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: ["#a855f7","#22d3ee","#f97316","#10b981","#6366f1"][i] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${s.value}%` }}
                    transition={{ delay: 0.3 + i * 0.05, duration: 0.5 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Watch time stats */}
      <motion.div
        className="bg-card border border-border/50 rounded-sm p-2"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <p className="text-xs font-medium text-foreground mb-2">Watch Time (minutes/day)</p>
        <div className="h-36 overflow-x-auto">
          <div style={{ minWidth: `${period * 30}px` }} className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyStats}>
                <defs>
                  <linearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#3f3f46" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={v => `${Math.floor(v/60)}m`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: "4px", fontSize: "10px", color: "#fafafa" }}
                  labelStyle={{ color: "#a1a1aa" }}
                  formatter={(v: number) => [`${Math.floor(v/60)}m ${v%60}s`, "Watch Time"]}
                />
                <Area type="monotone" dataKey="watchTime" stroke="#22d3ee" fill="url(#wg)" strokeWidth={2} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.div>

      {/* Audience breakdown */}
      <motion.div
        className="grid grid-cols-3 gap-2"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        {[
          { label: "Mobile", pct: 68, color: "#a855f7" },
          { label: "Desktop", pct: 24, color: "#22d3ee" },
          { label: "Tablet", pct: 8, color: "#f97316" },
        ].map(d => (
          <div key={d.label} className="bg-card border border-border/50 rounded-sm p-2 text-center">
            <div className="relative w-12 h-12 mx-auto mb-1">
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#3f3f46" strokeWidth="4" />
                <circle
                  cx="18" cy="18" r="14" fill="none"
                  stroke={d.color} strokeWidth="4"
                  strokeDasharray={`${d.pct * 0.879} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-foreground">
                {d.pct}%
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground">{d.label}</p>
          </div>
        ))}
      </motion.div>

    </div>
  )
}
