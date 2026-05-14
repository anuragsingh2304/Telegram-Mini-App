"use client"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { AnalyticsCard } from "@/components/analytics-card"
import { createClient } from "@/lib/supabase/client"
import { formatViews } from "@/lib/mock-data"
import {
  Eye,
  Clock,
  Users,
  Smartphone,
  Monitor,
  Tablet,
  TrendingUp,
  Globe,
  Play,
  Target
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from "recharts"

const COLORS = ["#a855f7", "#22d3ee", "#f97316"]

const RETENTION_DATA = [
  { time: "0:00", retention: 100 },
  { time: "0:30", retention: 92 },
  { time: "1:00", retention: 85 },
  { time: "2:00", retention: 78 },
  { time: "3:00", retention: 72 },
  { time: "5:00", retention: 65 },
  { time: "7:00", retention: 58 },
  { time: "10:00", retention: 48 },
]

export default function AnalyticsPage() {
  const [totalViews, setTotalViews] = useState(0)
  const [totalUsers, setTotalUsers] = useState(0)
  const [viewsData, setViewsData] = useState<{ date: string; views: number }[]>([])
  const [trafficSources, setTrafficSources] = useState<{ source: string; visits: number }[]>([])
  const [deviceStats, setDeviceStats] = useState([
    { device: "Mobile",  value: 72 },
    { device: "Desktop", value: 22 },
    { device: "Tablet",  value: 6 },
  ])
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<"7D" | "14D" | "30D">("14D")
  const supabase = createClient()

  const periodDays: Record<"7D" | "14D" | "30D", number> = { "7D": 7, "14D": 14, "30D": 30 }

  const fetchData = useCallback(async () => {
    setLoading(true)
    const days = periodDays[period]
    const since = new Date(Date.now() - days * 86400000).toISOString().split("T")[0]

    const [videosRes, usersRes, statsRes, trafficRes, deviceRes] = await Promise.all([
      supabase.from("videos").select("views"),
      supabase.from("users").select("id", { count: "exact" }),
      supabase.from("daily_stats").select("date, views").gte("date", since).order("date", { ascending: true }),
      supabase.from("traffic_sources").select("source, visits").order("visits", { ascending: false }).limit(6),
      supabase.from("device_stats").select("device, value").limit(3),
    ])

    const totalV = (videosRes.data ?? []).reduce((s, v) => s + (v.views ?? 0), 0)
    setTotalViews(totalV)
    setTotalUsers(usersRes.count ?? 0)

    setViewsData(
      (statsRes.data ?? []).map((d) => ({
        date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        views: d.views ?? 0,
      }))
    )

    if (trafficRes.data && trafficRes.data.length > 0) setTrafficSources(trafficRes.data)
    if (deviceRes.data && deviceRes.data.length > 0) setDeviceStats(deviceRes.data)

    setLoading(false)
  }, [supabase, period])

  useEffect(() => { fetchData() }, [fetchData])

  if (loading) {
    return (
      <div className="p-2 space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-20 bg-card border border-border/50 rounded-sm animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
          <div className="lg:col-span-2 h-60 bg-card border border-border/50 rounded-sm animate-pulse" />
          <div className="h-60 bg-card border border-border/50 rounded-sm animate-pulse" />
        </div>
      </div>
    )
  }

  const tooltipStyle = {
    backgroundColor: "#27272a",
    border: "1px solid #3f3f46",
    borderRadius: "4px",
    fontSize: "10px",
    color: "#fafafa"
  }

  return (
    <div className="p-2 space-y-4">
      {/* Stats Overview */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AnalyticsCard title="Total Views" value={formatViews(totalViews)} change="All time" changeType="positive" icon={Eye} />
        <AnalyticsCard title="Watch Time" value="—" change="From daily_stats" changeType="positive" icon={Clock} />
        <AnalyticsCard title="Users" value={formatViews(totalUsers)} change="Registered" changeType="positive" icon={Users} />
        <AnalyticsCard title="Ad Completion" value="—" change="Ad network data" changeType="positive" icon={Target} />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        {/* Views Over Time */}
        <motion.div
          className="lg:col-span-2 p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-medium text-foreground flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              Views Trend
            </h3>
            <div className="flex gap-1">
              {(["7D", "14D", "30D"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-2 py-0.5 text-[10px] rounded-sm transition-colors ${period === p ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          {viewsData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-[10px] text-muted-foreground">
              No daily stats data for this period
            </div>
          ) : (
            <div className="h-48 overflow-x-auto">
              <div className="min-w-[600px] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={viewsData}>
                    <defs>
                      <linearGradient id="viewsGradientFull" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                    <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                    <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#a1a1aa" }} />
                    <Area type="monotone" dataKey="views" stroke="#a855f7" fill="url(#viewsGradientFull)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </motion.div>

        {/* Device Stats */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-primary" />
            Device Distribution
          </h3>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={deviceStats} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={2} dataKey="value">
                  {deviceStats.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#a1a1aa" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {deviceStats.map((stat, i) => {
              const icons = { Mobile: Smartphone, Desktop: Monitor, Tablet: Tablet }
              const Icon = icons[stat.device as keyof typeof icons] || Smartphone
              return (
                <div key={stat.device} className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i] }} />
                  <Icon className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-foreground flex-1">{stat.device}</span>
                  <span className="text-[10px] text-muted-foreground">{stat.value}%</span>
                </div>
              )
            })}
          </div>
        </motion.div>
      </div>

      {/* Traffic Sources and Retention */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {/* Traffic Sources */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-primary" />
            Traffic Sources
          </h3>
          {trafficSources.length === 0 ? (
            <div className="h-40 flex items-center justify-center text-[10px] text-muted-foreground">
              No traffic source data yet
            </div>
          ) : (
            <div className="h-40 overflow-x-auto">
              <div className="min-w-[350px] h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trafficSources} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                    <XAxis type="number" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v / 1000}K`} />
                    <YAxis type="category" dataKey="source" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} width={60} />
                    <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#a1a1aa" }} />
                    <Bar dataKey="visits" fill="#a855f7" radius={[0, 2, 2, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </motion.div>

        {/* Audience Retention */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5 text-primary" />
            Audience Retention
          </h3>
          <div className="h-40 overflow-x-auto">
            <div className="min-w-[350px] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={RETENTION_DATA}>
                  <defs>
                    <linearGradient id="retentionGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: "#a1a1aa" }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: "#a1a1aa" }} />
                  <Area type="monotone" dataKey="retention" stroke="#22d3ee" fill="url(#retentionGradient)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
