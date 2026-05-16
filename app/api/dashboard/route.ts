import { createServiceClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET() {
  const supabase = createServiceClient()
  const today = new Date().toISOString().slice(0, 10)

  // Run all queries in parallel
  const [
    telegramUsersRes,
    newUsersRes,
    linksRes,
    totalLinkViewsRes,
    todayLinkViewsRes,
    videoViewsRes,
    todayVideoViewsRes,
    dailyStatsRes,
    destClicksGraphRes,
    cpmRes,
    topLinksRes,
    recentUsersRes,
  ] = await Promise.all([
    // Total telegram users
    supabase.from("telegram_users").select("id", { count: "exact", head: true }),

    // New users today
    supabase
      .from("telegram_users")
      .select("id", { count: "exact", head: true })
      .gte("created_at", today),

    // Total short links
    supabase.from("shortened_links").select("id, clicks, bot_clicks, miniapp_clicks", { count: "exact" }),

    // Total link views (all time) from link_views table
    supabase.from("link_views").select("bot_views, direct_views, miniapp_views"),

    // Today link views
    supabase
      .from("link_views")
      .select("bot_views, direct_views, miniapp_views")
      .eq("view_date", today),

    // Total video views (all time)
    supabase.from("video_views").select("view_count"),

    // Today video views
    supabase.from("video_views").select("view_count").eq("view_date", today).maybeSingle(),

    // Last 30 days daily stats (views + revenue)
    supabase
      .from("daily_stats")
      .select("date, views, revenue")
      .order("date", { ascending: true })
      .limit(30),

    // Last 30 days destination clicks from link_views (grouped by date)
    supabase
      .from("link_views")
      .select("view_date, destination_clicks")
      .gte("view_date", (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10) })())
      .order("view_date", { ascending: true }),

    // CPM rate
    supabase
      .from("cpm_settings")
      .select("cpm_rate")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle(),

    // Top 5 links by total clicks
    supabase
      .from("shortened_links")
      .select("id, title, short_code, clicks, bot_clicks, miniapp_clicks, destination_clicks, created_at")
      .order("clicks", { ascending: false })
      .limit(5),

    // Recent 8 telegram users
    supabase
      .from("telegram_users")
      .select("telegram_id, first_name, last_name, username, created_at, daily_views")
      .order("created_at", { ascending: false })
      .limit(8),
  ])

  const cpmRate: number = cpmRes.data?.cpm_rate ?? 1.0

  // ── Aggregations ─────────────────────────────────────────────────────────────

  const totalUsers = telegramUsersRes.count ?? 0
  const newUsersToday = newUsersRes.count ?? 0

  // Total clicks from shortened_links (existing counters)
  const allLinks = linksRes.data ?? []
  const totalLinks = linksRes.count ?? allLinks.length
  const totalLinkClicks       = allLinks.reduce((s, l) => s + (l.clicks ?? 0), 0)
  const totalBotClicks        = allLinks.reduce((s, l) => s + (l.bot_clicks ?? 0), 0)
  const totalDestinationClicks = allLinks.reduce((s, l) => s + ((l as { destination_clicks?: number }).destination_clicks ?? 0), 0)

  // Link views from link_views table
  const allLinkViews     = totalLinkViewsRes.data ?? []
  const totalLinkViews   = allLinkViews.reduce((s, r) => s + (r.bot_views ?? 0) + (r.direct_views ?? 0) + (r.miniapp_views ?? 0), 0)
  const todayLinkViewsArr = todayLinkViewsRes.data ?? []
  const todayLinkViews    = todayLinkViewsArr.reduce((s, r) => s + (r.bot_views ?? 0) + (r.direct_views ?? 0) + (r.miniapp_views ?? 0), 0)
  const todayBotViews     = todayLinkViewsArr.reduce((s, r) => s + (r.bot_views ?? 0), 0)

  // Video views
  const totalVideoViews = (videoViewsRes.data ?? []).reduce((s, r) => s + (r.view_count ?? 0), 0)
  const todayVideoViews = todayVideoViewsRes.data?.view_count ?? 0

  // Combined views
  const totalViews = totalLinkViews + totalVideoViews
  const todayViews = todayLinkViews + todayVideoViews

  // Revenue = (total views / 1000) * cpm_rate
  const totalRevenue = (totalViews / 1000) * cpmRate
  const todayRevenue = (todayViews / 1000) * cpmRate

  // ── Daily graph (last 30 days with gap-fill) ───────────────────────────────
  const rawStats: Record<string, { views: number; revenue: number }> = {}
  for (const row of dailyStatsRes.data ?? []) {
    rawStats[row.date] = { views: row.views ?? 0, revenue: row.revenue ?? 0 }
  }

  // Aggregate destination_clicks by date from link_views
  const rawDestClicks: Record<string, number> = {}
  for (const row of destClicksGraphRes.data ?? []) {
    const d = row.view_date as string
    rawDestClicks[d] = (rawDestClicks[d] ?? 0) + (row.destination_clicks ?? 0)
  }

  const graphData: { date: string; label: string; views: number; revenue: number; destination_clicks: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key   = d.toISOString().slice(0, 10)
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    graphData.push({
      date:               key,
      label,
      views:              rawStats[key]?.views ?? 0,
      revenue:            rawStats[key]?.revenue ?? 0,
      destination_clicks: rawDestClicks[key] ?? 0,
    })
  }

  // ── Top links with view data ────────────────────────────────────────────────
  const topLinks = (topLinksRes.data ?? []).map(l => ({
    id:                  l.id,
    title:               l.title ?? l.short_code,
    short_code:          l.short_code,
    total_clicks:        l.clicks ?? 0,
    bot_clicks:          l.bot_clicks ?? 0,
    miniapp_clicks:      l.miniapp_clicks ?? 0,
    destination_clicks:  (l as { destination_clicks?: number }).destination_clicks ?? 0,
  }))

  // ── Recent users ────────────────────────────────────────────────────────────
  const recentUsers = (recentUsersRes.data ?? []).map(u => ({
    telegram_id:  u.telegram_id,
    name:         [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || `User ${u.telegram_id}`,
    username:     u.username,
    daily_views:  u.daily_views ?? 0,
    joined_at:    u.created_at,
  }))

  return NextResponse.json({
    ok: true,
    stats: {
      totalUsers,
      newUsersToday,
      totalLinks,
      totalLinkClicks,
      totalBotClicks,
      totalDestinationClicks,
      totalLinkViews,
      todayLinkViews,
      todayBotViews,
      totalVideoViews,
      todayVideoViews,
      totalViews,
      todayViews,
      totalRevenue,
      todayRevenue,
      cpmRate,
    },
    graphData,
    topLinks,
    recentUsers,
  })
}
