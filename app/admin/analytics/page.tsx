"use client"

import { motion } from "framer-motion"
import { AnalyticsCard } from "@/components/analytics-card"
import { mockAnalytics, formatViews } from "@/lib/mock-data"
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

export default function AnalyticsPage() {
  return (
    <div className="p-2 space-y-4">
      {/* Stats Overview */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <AnalyticsCard
          title="Total Views"
          value={formatViews(mockAnalytics.totalViews)}
          change="+12.5%"
          changeType="positive"
          icon={Eye}
        />
        <AnalyticsCard
          title="Watch Time"
          value={`${Math.round(mockAnalytics.watchTime / 60)}h`}
          change="+8.3%"
          changeType="positive"
          icon={Clock}
        />
        <AnalyticsCard
          title="Subscribers"
          value={formatViews(mockAnalytics.subscribers)}
          change="+5.2%"
          changeType="positive"
          icon={Users}
        />
        <AnalyticsCard
          title="Ad Completion"
          value="94.2%"
          change="+2.1%"
          changeType="positive"
          icon={Target}
        />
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
              {["7D", "14D", "30D"].map((period, i) => (
                <button
                  key={period}
                  className={`px-2 py-0.5 text-[10px] rounded-sm transition-colors ${
                    i === 1
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <div className="h-48 overflow-x-auto">
            <div className="min-w-[600px] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockAnalytics.viewsData}>
                  <defs>
                    <linearGradient id="viewsGradientFull" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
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
                    fill="url(#viewsGradientFull)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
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
                <Pie
                  data={mockAnalytics.deviceStats}
                  cx="50%"
                  cy="50%"
                  innerRadius={35}
                  outerRadius={55}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {mockAnalytics.deviceStats.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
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
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {mockAnalytics.deviceStats.map((stat, index) => {
              const icons = { Mobile: Smartphone, Desktop: Monitor, Tablet: Tablet }
              const Icon = icons[stat.device as keyof typeof icons] || Smartphone
              return (
                <div key={stat.device} className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: COLORS[index] }}
                  />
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
          <div className="h-40 overflow-x-auto">
            <div className="min-w-[350px] h-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mockAnalytics.trafficSources} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v / 1000}K`}
                  />
                  <YAxis
                    type="category"
                    dataKey="source"
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                    width={60}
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
                  <Bar dataKey="visits" fill="#a855f7" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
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
                <AreaChart
                  data={[
                    { time: "0:00", retention: 100 },
                    { time: "0:30", retention: 92 },
                    { time: "1:00", retention: 85 },
                    { time: "2:00", retention: 78 },
                    { time: "3:00", retention: 72 },
                    { time: "5:00", retention: 65 },
                    { time: "7:00", retention: 58 },
                    { time: "10:00", retention: 48 },
                  ]}
                >
                  <defs>
                    <linearGradient id="retentionGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" opacity={0.3} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 9, fill: "#a1a1aa" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}%`}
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
                    dataKey="retention"
                    stroke="#22d3ee"
                    fill="url(#retentionGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Ad Performance */}
      <motion.div
        className="grid grid-cols-2 lg:grid-cols-4 gap-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <div className="p-2 rounded-sm bg-card border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Ad Impressions</p>
          <p className="text-lg font-bold text-foreground mt-0.5">{formatViews(mockAnalytics.adImpressions)}</p>
          <p className="text-[10px] text-green-500">+15.3% from last week</p>
        </div>
        <div className="p-2 rounded-sm bg-card border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Ad Clicks</p>
          <p className="text-lg font-bold text-foreground mt-0.5">45.2K</p>
          <p className="text-[10px] text-green-500">+8.7% from last week</p>
        </div>
        <div className="p-2 rounded-sm bg-card border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">CTR</p>
          <p className="text-lg font-bold text-foreground mt-0.5">5.08%</p>
          <p className="text-[10px] text-muted-foreground">Industry avg: 3.2%</p>
        </div>
        <div className="p-2 rounded-sm bg-card border border-border/50">
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">eCPM</p>
          <p className="text-lg font-bold text-foreground mt-0.5">$14.20</p>
          <p className="text-[10px] text-green-500">+2.3% from last week</p>
        </div>
      </motion.div>
    </div>
  )
}
