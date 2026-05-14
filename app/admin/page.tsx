"use client"

import { motion } from "framer-motion"
import { useEffect, useState, useCallback } from "react"
import { AnalyticsCard } from "@/components/analytics-card"
import { CompactTable } from "@/components/compact-table"
import { createClient } from "@/lib/supabase/client"
import { formatViews } from "@/lib/mock-data"
import {
  Eye,
  Video,
  DollarSign,
  Users,
  TrendingUp,
  Upload,
  Award,
  MessageCircle,
  Heart
} from "lucide-react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from "recharts"

interface DashboardStats {
  totalViews: number
  totalVideos: number
  totalUsers: number
  totalRevenue: number
}

interface VideoRow {
  id: string
  title: string
  views: number
  revenue: number
}

interface ActivityRow {
  type: string
  message: string
  created_at: string
}

const activityIcons: Record<string, typeof Upload> = {
  upload: Upload,
  milestone: Award,
  revenue: DollarSign,
  comment: MessageCircle,
  like: Heart,
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  return `${Math.floor(hrs / 24)}d ago`
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({ totalViews: 0, totalVideos: 0, totalUsers: 0, totalRevenue: 0 })
  const [topVideos, setTopVideos] = useState<VideoRow[]>([])
  const [activity, setActivity] = useState<ActivityRow[]>([])
  const [viewsData, setViewsData] = useState<{ date: string; views: number; revenue: number }[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  const fetchData = useCallback(async () => {
    setLoading(true)

    const [videosRes, usersRes, topVideosRes, activityRes, viewsRes] = await Promise.all([
      supabase.from("videos").select("id, views, price", { count: "exact" }),
      supabase.from("users").select("id", { count: "exact" }),
      supabase.from("videos").select("id, title, views").order("views", { ascending: false }).limit(5),
      supabase.from("activity_log").select("type, message, created_at").order("created_at", { ascending: false }).limit(8),
      supabase.from("daily_stats").select("date, views, revenue").order("date", { ascending: true }).limit(14),
    ])

    // Aggregate stats
    const videos = videosRes.data ?? []
    const totalViews = videos.reduce((s, v) => s + (v.views ?? 0), 0)
    const totalRevenue = videos.reduce((s, v) => s + (v.price ?? 0), 0)
    setStats({
      totalViews,
      totalVideos: videosRes.count ?? videos.length,
      totalUsers: usersRes.count ?? 0,
      totalRevenue,
    })

    setTopVideos(
      (topVideosRes.data ?? []).map((v) => ({
        id: v.id,
        title: v.title,
        views: v.views ?? 0,
        revenue: 0,
      }))
    )

    setActivity(activityRes.data ?? [])
    setViewsData(
      (viewsRes.data ?? []).map((d) => ({
        date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        views: d.views ?? 0,
        revenue: d.revenue ?? 0,
      }))
    )

    setLoading(false)
  }, [supabase])

  useEffect(() => { fetchData() }, [fetchData])

  const topVideosColumns = [
    {
      key: "title",
      header: "Video",
      render: (item: VideoRow) => <span className="truncate max-w-[120px] block">{item.title}</span>,
    },
    {
      key: "views",
      header: "Views",
      render: (item: VideoRow) => formatViews(item.views),
    },
  ]

  if (loading) {
    return (
      <div className="p-2 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-card border border-border/50 rounded-sm animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-52 bg-card border border-border/50 rounded-sm animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-2 space-y-4">
      {/* Stats Cards */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AnalyticsCard
          title="Total Views"
          value={formatViews(stats.totalViews)}
          change="All time"
          changeType="positive"
          icon={Eye}
        />
        <AnalyticsCard
          title="Videos"
          value={stats.totalVideos}
          change="In library"
          changeType="positive"
          icon={Video}
        />
        <AnalyticsCard
          title="Users"
          value={formatViews(stats.totalUsers)}
          change="Registered"
          changeType="positive"
          icon={Users}
        />
        <AnalyticsCard
          title="Revenue"
          value={`$${stats.totalRevenue.toLocaleString()}`}
          change="Estimated"
          changeType="positive"
          icon={DollarSign}
        />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {/* Views Chart */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              Views Overview
            </h3>
            <span className="text-[10px] text-muted-foreground">Last 14 days</span>
          </div>
          {viewsData.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-[10px] text-muted-foreground">
              No daily stats data yet
            </div>
          ) : (
            <div className="h-40 overflow-x-auto">
              <div className="min-w-[500px] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={viewsData}>
                    <defs>
                      <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: "4px", fontSize: "10px", color: "#fafafa" }}
                      labelStyle={{ color: "#a1a1aa" }}
                    />
                    <Area type="monotone" dataKey="views" stroke="#a855f7" fill="url(#viewsGradient)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </motion.div>

        {/* Revenue Chart */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-primary" />
              Revenue Overview
            </h3>
            <span className="text-[10px] text-muted-foreground">Last 14 days</span>
          </div>
          {viewsData.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-[10px] text-muted-foreground">
              No daily stats data yet
            </div>
          ) : (
            <div className="h-40 overflow-x-auto">
              <div className="min-w-[500px] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={viewsData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#27272a", border: "1px solid #3f3f46", borderRadius: "4px", fontSize: "10px", color: "#fafafa" }}
                      labelStyle={{ color: "#a1a1aa" }}
                    />
                    <Line type="monotone" dataKey="revenue" stroke="#22d3ee" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {/* Top Videos */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-primary" />
            Top Performing Videos
          </h3>
          {topVideos.length === 0 ? (
            <p className="text-[10px] text-muted-foreground py-4 text-center">No videos yet</p>
          ) : (
            <CompactTable data={topVideos} columns={topVideosColumns} />
          )}
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2">Recent Activity</h3>
          {activity.length === 0 ? (
            <p className="text-[10px] text-muted-foreground py-4 text-center">No activity yet</p>
          ) : (
            <div className="space-y-2">
              {activity.map((item, index) => {
                const Icon = activityIcons[item.type] || Upload
                return (
                  <motion.div
                    key={index}
                    className="flex items-start gap-2 p-1.5 rounded-sm hover:bg-accent/50 transition-colors"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + index * 0.05 }}
                  >
                    <div className="w-6 h-6 rounded-sm bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3 h-3 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-foreground truncate">{item.message}</p>
                      <p className="text-[10px] text-muted-foreground">{timeAgo(item.created_at)}</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
