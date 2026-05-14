"use client"

import { motion } from "framer-motion"
import { AnalyticsCard } from "@/components/analytics-card"
import { CompactTable } from "@/components/compact-table"
import { mockAnalytics, formatViews } from "@/lib/mock-data"
import {
  Eye,
  Video,
  DollarSign,
  Megaphone,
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

const activityIcons: Record<string, typeof Upload> = {
  upload: Upload,
  milestone: Award,
  revenue: DollarSign,
  comment: MessageCircle,
  like: Heart,
}

export default function AdminDashboard() {
  const topVideosColumns = [
    {
      key: "title",
      header: "Video",
      render: (item: { title: string }) => (
        <span className="truncate max-w-[120px] block">{item.title}</span>
      )
    },
    {
      key: "views",
      header: "Views",
      render: (item: { views: number }) => formatViews(item.views)
    },
    {
      key: "revenue",
      header: "Revenue",
      render: (item: { revenue: number }) => `$${item.revenue}`
    },
  ]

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
          value={formatViews(mockAnalytics.totalViews)}
          change="+12.5% from last month"
          changeType="positive"
          icon={Eye}
        />
        <AnalyticsCard
          title="Videos"
          value={mockAnalytics.totalVideos}
          change="+24 new this week"
          changeType="positive"
          icon={Video}
        />
        <AnalyticsCard
          title="Revenue"
          value={`$${mockAnalytics.totalRevenue.toLocaleString()}`}
          change="+8.2% from last month"
          changeType="positive"
          icon={DollarSign}
        />
        <AnalyticsCard
          title="Ad Impressions"
          value={formatViews(mockAnalytics.adImpressions)}
          change="+15.3% from last month"
          changeType="positive"
          icon={Megaphone}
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
          <div className="h-40 overflow-x-auto">
            <div className="min-w-[500px] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockAnalytics.viewsData}>
                  <defs>
                    <linearGradient id="viewsGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v / 1000}K`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#27272a",
                      border: "1px solid #3f3f46",
                      borderRadius: "4px",
                      fontSize: "10px",
                      color: "#fafafa"
                    }}
                    labelStyle={{ color: "#a1a1aa" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="views"
                    stroke="#a855f7"
                    fill="url(#viewsGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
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
          <div className="h-40 overflow-x-auto">
            <div className="min-w-[500px] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mockAnalytics.viewsData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#27272a",
                      border: "1px solid #3f3f46",
                      borderRadius: "4px",
                      fontSize: "10px",
                      color: "#fafafa"
                    }}
                    labelStyle={{ color: "#a1a1aa" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#22d3ee"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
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
          <CompactTable
            data={mockAnalytics.topVideos}
            columns={topVideosColumns}
          />
        </motion.div>

        {/* Recent Activity */}
        <motion.div
          className="p-2 rounded-sm bg-card border border-border/50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <h3 className="text-xs font-medium text-foreground mb-2">Recent Activity</h3>
          <div className="space-y-2">
            {mockAnalytics.recentActivity.map((activity, index) => {
              const Icon = activityIcons[activity.type] || Upload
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
                    <p className="text-xs text-foreground truncate">{activity.message}</p>
                    <p className="text-[10px] text-muted-foreground">{activity.time}</p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
