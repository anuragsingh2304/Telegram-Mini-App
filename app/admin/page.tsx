"use client"

import { motion } from "framer-motion"
import { useEffect, useState, useCallback } from "react"
import {
  Eye, Users, Link2, DollarSign, TrendingUp,
  RefreshCw, ArrowUpRight, CalendarDays, Zap,
  Bot, Smartphone, MousePointer, Film,
  UserPlus, Activity, MousePointerClick,
} from "lucide-react"
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts"

// ── Types ─────────────────────────────────────────────────────────────────────

interface DashStats {
  totalUsers: number
  newUsersToday: number
  totalLinks: number
  totalLinkClicks: number
  totalBotClicks: number
  totalDestinationClicks: number
  totalLinkViews: number
  todayLinkViews: number
  todayBotViews: number
  totalVideoViews: number
  todayVideoViews: number
  totalViews: number
  todayViews: number
  totalRevenue: number
  todayRevenue: number
  cpmRate: number
}

interface GraphPoint {
  date: string
  label: string
  views: number
  revenue: number
  destination_clicks: number
}

interface TopLink {
  id: string
  title: string
  short_code: string
  total_clicks: number
  bot_clicks: number
  miniapp_clicks: number
  destination_clicks: number
}

interface RecentUser {
  telegram_id: number
  name: string
  username: string | null
  daily_views: number
  joined_at: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M"
  if (n >= 1_000)     return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K"
  return n.toLocaleString()
}

function fmtMoney(n: number): string {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1)  return "just now"
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({
  title, value, sub, subLabel, icon: Icon, accent, delay = 0,
}: {
  title: string
  value: string
  sub?: string
  subLabel?: string
  icon: React.ElementType
  accent: string
  delay?: number
}) {
  return (
    <motion.div
      className="bg-card border border-border/50 rounded-sm p-3 flex flex-col gap-2"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.25 }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className={`w-6 h-6 rounded-sm flex items-center justify-center ${accent}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div>
        <p className="text-xl font-bold text-foreground leading-none">{value}</p>
        {sub && (
          <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
            <ArrowUpRight className="w-2.5 h-2.5 text-green-400" />
            <span className="text-green-400 font-medium">{sub}</span>
            {subLabel && <span>{subLabel}</span>}
          </p>
        )}
      </div>
    </motion.div>
  )
}

// ── Custom Tooltip ────────────────────────────────────────────────────────────

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-popover border border-border/60 rounded-sm p-2 shadow-xl text-[10px]">
      <p className="text-muted-foreground mb-1">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full inline-block" style={{ background: p.color }} />
          <span className="text-muted-foreground capitalize">{p.name}:</span>
          <span className="font-medium text-foreground">
            {p.name === "revenue" ? fmtMoney(p.value) : fmtNum(p.value)}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Section Header ─────────────────────────────────────────────────────────────

function SectionHeader({ icon: Icon, title, sub }: { icon: React.ElementType; title: string; sub?: string }) {
  return (
    <div className="flex items-center justify-between mb-2">
      <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5 text-primary" />
        {title}
      </h3>
      {sub && <span className="text-[10px] text-muted-foreground">{sub}</span>}
    </div>
  )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`bg-border/40 rounded-sm animate-pulse ${className}`} />
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const [stats, setStats]       = useState<DashStats | null>(null)
  const [graph, setGraph]       = useState<GraphPoint[]>([])
  const [topLinks, setTopLinks] = useState<TopLink[]>([])
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [range, setRange]       = useState<7 | 14 | 30>(30)

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError(null)
    try {
      const res  = await fetch("/api/dashboard")
      const json = await res.json()
      if (!json.ok) throw new Error(json.error ?? "Failed")
      setStats(json.stats)
      setGraph(json.graphData)
      setTopLinks(json.topLinks)
      setRecentUsers(json.recentUsers)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard")
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const visibleGraph = graph.slice(-range)

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-2 space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[0,1,2,3].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {[0,1,2,3].map(i => <Skeleton key={i} className="h-16" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 flex flex-col items-center gap-3 text-center">
        <p className="text-sm text-destructive">{error}</p>
        <button onClick={() => load()} className="text-xs px-3 py-1.5 bg-primary text-primary-foreground rounded-sm">Retry</button>
      </div>
    )
  }

  if (!stats) return null

  const s = stats

  return (
    <div className="p-2 space-y-3">

      {/* Header row */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-sm font-bold text-foreground">Dashboard</h1>
          <p className="text-[10px] text-muted-foreground">Real-time stats — CPM: {fmtMoney(s.cpmRate)} / 1K views</p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={refreshing}
          className="flex items-center gap-1.5 text-[10px] text-muted-foreground hover:text-foreground px-2 py-1 rounded-sm border border-border/50 transition-colors"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* ── Primary stat cards ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <StatCard title="Total Users"   value={fmtNum(s.totalUsers)}    sub={`+${fmtNum(s.newUsersToday)}`} subLabel="today"   icon={Users}      accent="bg-blue-500/15 text-blue-400"    delay={0}    />
        <StatCard title="Total Views"   value={fmtNum(s.totalViews)}    sub={fmtNum(s.todayViews)}          subLabel="today"   icon={Eye}        accent="bg-purple-500/15 text-purple-400" delay={0.04} />
        <StatCard title="Total Revenue" value={fmtMoney(s.totalRevenue)} sub={fmtMoney(s.todayRevenue)}    subLabel="today"   icon={DollarSign} accent="bg-green-500/15 text-green-400"   delay={0.08} />
        <StatCard title="Total Links"   value={fmtNum(s.totalLinks)}    sub={fmtNum(s.totalLinkClicks)}    subLabel="views"   icon={Link2}              accent="bg-amber-500/15 text-amber-400"        delay={0.12} />
        <StatCard title="Dest. Clicks"  value={fmtNum(s.totalDestinationClicks)} sub={s.totalLinkClicks > 0 ? Math.round((s.totalDestinationClicks / s.totalLinkClicks) * 100) + "%" : "0%"} subLabel="CTR" icon={MousePointerClick} accent="bg-green-500/15 text-green-400" delay={0.16} />
      </div>

      {/* ── Secondary stat row ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {[
          { label: "Today Bot Views",    val: fmtNum(s.todayBotViews),    icon: Bot,          accent: "text-cyan-400" },
          { label: "Today Link Views",   val: fmtNum(s.todayLinkViews),   icon: MousePointer, accent: "text-indigo-400" },
          { label: "Today Video Views",  val: fmtNum(s.todayVideoViews),  icon: Film,         accent: "text-orange-400" },
          { label: "New Users Today",    val: fmtNum(s.newUsersToday),    icon: UserPlus,     accent: "text-pink-400" },
        ].map(({ label, val, icon: Icon, accent }, i) => (
          <motion.div
            key={label}
            className="bg-card border border-border/50 rounded-sm p-2.5 flex items-center gap-2"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 + i * 0.04 }}
          >
            <Icon className={`w-4 h-4 ${accent} flex-shrink-0`} />
            <div>
              <p className="text-[10px] text-muted-foreground leading-none mb-0.5">{label}</p>
              <p className="text-sm font-bold text-foreground leading-none">{val}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* ── Charts row ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1 justify-end">
        {([7, 14, 30] as const).map(r => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`text-[10px] px-2 py-0.5 rounded-sm border transition-colors ${
              range === r
                ? "border-primary bg-primary/10 text-primary"
                : "border-border/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            {r}d
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">

        {/* Views chart */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}
        >
          <SectionHeader icon={TrendingUp} title="Daily Views" sub={`Last ${range} days`} />
          {visibleGraph.every(p => p.views === 0) ? (
            <div className="h-44 flex flex-col items-center justify-center text-[10px] text-muted-foreground gap-1">
              <Activity className="w-6 h-6 opacity-30" />
              No view data yet — views will appear here once users start clicking links
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={176}>
              <AreaChart data={visibleGraph} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="gViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#a855f7" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} tickFormatter={v => fmtNum(v)} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="views" name="views" stroke="#a855f7" fill="url(#gViews)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Revenue chart */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }}
        >
          <SectionHeader icon={DollarSign} title="Daily Revenue" sub={`Last ${range} days · CPM $${s.cpmRate}`} />
          {visibleGraph.every(p => p.revenue === 0) ? (
            <div className="h-44 flex flex-col items-center justify-center text-[10px] text-muted-foreground gap-1">
              <DollarSign className="w-6 h-6 opacity-30" />
              Revenue calculated from views × CPM — will show as views come in
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={176}>
              <AreaChart data={visibleGraph} margin={{ top: 4, right: 4, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="gRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%"   stopColor="#22d3ee" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                <YAxis tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} tickFormatter={v => `$${v}`} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="revenue" name="revenue" stroke="#22d3ee" fill="url(#gRev)" strokeWidth={2} dot={false} activeDot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* ── Views breakdown bar chart ───────────────────────────────────────── */}
      <motion.div
        className="bg-card border border-border/50 rounded-sm p-3"
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.36 }}
      >
        <SectionHeader icon={CalendarDays} title="Views Breakdown" sub={`Link vs Video · Last ${range} days`} />
        {visibleGraph.every(p => p.views === 0) ? (
          <div className="h-36 flex items-center justify-center text-[10px] text-muted-foreground">No data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={144}>
            <BarChart data={visibleGraph} margin={{ top: 4, right: 4, left: -24, bottom: 0 }} barSize={6}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9, fill: "#71717a" }} tickLine={false} axisLine={false} tickFormatter={v => fmtNum(v)} />
              <Tooltip content={<ChartTooltip />} />
              <Legend wrapperStyle={{ fontSize: "9px", color: "#71717a", paddingTop: "4px" }} />
              <Bar dataKey="views"              name="views"     fill="#a855f7" radius={[2,2,0,0]} />
              <Bar dataKey="destination_clicks" name="dest.clicks" fill="#22c55e" radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </motion.div>

      {/* ── Tables row ─────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">

        {/* Top links */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.40 }}
        >
          <SectionHeader icon={Link2} title="Top Links by Clicks" />
          {topLinks.length === 0 ? (
            <p className="text-[10px] text-muted-foreground py-6 text-center">No links yet</p>
          ) : (
            <div className="space-y-1">
              {topLinks.map((link, i) => (
                <div key={link.id} className="flex items-center gap-2 p-1.5 rounded-sm hover:bg-accent/40 transition-colors">
                  <span className="text-[10px] text-muted-foreground w-4 text-right flex-shrink-0">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground truncate">{link.title}</p>
                    <p className="text-[9px] text-muted-foreground font-mono">{link.short_code}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span title="Bot clicks" className="flex items-center gap-0.5 text-[10px] text-cyan-400">
                      <Bot className="w-2.5 h-2.5" />{fmtNum(link.bot_clicks)}
                    </span>
                    <span title="Total views" className="flex items-center gap-0.5 text-[10px] text-foreground font-medium">
                      <MousePointer className="w-2.5 h-2.5 text-muted-foreground" />{fmtNum(link.total_clicks)}
                    </span>
                    <span title="Reached destination" className="flex items-center gap-0.5 text-[10px] text-green-400 font-medium">
                      <MousePointerClick className="w-2.5 h-2.5" />{fmtNum(link.destination_clicks)}
                      {link.total_clicks > 0 && (
                        <span className="text-[9px] text-muted-foreground">
                          ({Math.round((link.destination_clicks / link.total_clicks) * 100)}%)
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Recent users */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-3"
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.44 }}
        >
          <SectionHeader icon={Users} title="Recent Users" />
          {recentUsers.length === 0 ? (
            <p className="text-[10px] text-muted-foreground py-6 text-center">No users yet</p>
          ) : (
            <div className="space-y-1">
              {recentUsers.map(u => (
                <div key={u.telegram_id} className="flex items-center gap-2 p-1.5 rounded-sm hover:bg-accent/40 transition-colors">
                  <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-[9px] text-primary font-bold">
                      {(u.name[0] ?? "?").toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-foreground truncate">{u.name}</p>
                    <p className="text-[9px] text-muted-foreground">
                      {u.username ? `@${u.username} · ` : ""}{timeAgo(u.joined_at)}
                    </p>
                  </div>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0 flex items-center gap-0.5">
                    <Eye className="w-2.5 h-2.5" />{u.daily_views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

      </div>

      {/* ── Revenue info row ──────────────────────────────────────────────── */}
      <motion.div
        className="grid grid-cols-3 gap-2"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.48 }}
      >
        {[
          { label: "All-time Views",   val: fmtNum(s.totalViews),       icon: Eye,         color: "text-purple-400" },
          { label: "All-time Revenue", val: fmtMoney(s.totalRevenue),   icon: DollarSign,  color: "text-green-400" },
          { label: "CPM Rate",         val: `$${s.cpmRate} / 1K`,       icon: Zap,         color: "text-amber-400" },
        ].map(({ label, val, icon: Icon, color }) => (
          <div key={label} className="bg-card border border-border/50 rounded-sm p-2 text-center">
            <Icon className={`w-3.5 h-3.5 ${color} mx-auto mb-1`} />
            <p className="text-[10px] text-muted-foreground">{label}</p>
            <p className="text-xs font-bold text-foreground">{val}</p>
          </div>
        ))}
      </motion.div>

    </div>
  )
}
