import { createClient, createServiceClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(req.url)

  const page   = Math.max(1, Number(searchParams.get("page")  ?? 1))
  const limit  = Math.min(100, Math.max(1, Number(searchParams.get("limit") ?? 25)))
  const sort   = searchParams.get("sort")   ?? "created_at"
  const dir    = searchParams.get("dir")    ?? "desc"
  const filter = searchParams.get("filter") ?? "all"
  const search = (searchParams.get("search") ?? "").trim()
  const from   = (page - 1) * limit

  const ALLOWED_SORT = ["created_at", "expires_at", "title", "user_telegram_id", "size"]
  const safeSort = ALLOWED_SORT.includes(sort) ? sort : "created_at"
  const safeDir  = dir === "asc"

  // ── Stats ──────────────────────────────────────────────────────────────────
  const now = new Date().toISOString()
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  const todayIso = todayStart.toISOString()

  const { data: allStats } = await supabase
    .from("video_sessions")
    .select("id, expires_at, created_at, user_telegram_id, views")

  // Also include archived stats from deleted sessions for total_views
  const { data: archivedStats } = await supabase
    .from("video_stats")
    .select("views")

  const stats = {
    total:         allStats?.length ?? 0,
    active:        allStats?.filter(s => new Date(s.expires_at) > new Date()).length ?? 0,
    expired:       allStats?.filter(s => new Date(s.expires_at) <= new Date()).length ?? 0,
    today_created: allStats?.filter(s => s.created_at >= todayIso).length ?? 0,
    unique_users:  new Set(allStats?.map(s => s.user_telegram_id).filter(Boolean)).size ?? 0,
    total_views:   (allStats?.reduce((sum, s) => sum + ((s as { views?: number }).views ?? 0), 0) ?? 0) +
                   (archivedStats?.reduce((sum, s) => sum + ((s as { views?: number }).views ?? 0), 0) ?? 0),
  }

  // ── Base query ─────────────────────────────────────────────────────────────
  let query = supabase
    .from("video_sessions")
    .select("id, title, stream_url, download_url, all_stream_urls, poster, size, duration, quality, channel_url, user_telegram_id, expires_at, created_at, chat_id, bot_message_ids", { count: "exact" })

  // Filter
  if (filter === "active")  query = query.gt("expires_at", now)
  if (filter === "expired") query = query.lte("expires_at", now)
  if (filter === "today")   query = query.gte("created_at", todayIso)

  // Search
  if (search) {
    // Search by title or user_telegram_id (cast to text)
    query = query.or(`title.ilike.%${search}%,id.ilike.%${search}%`)
  }

  // Sort + paginate
  query = query.order(safeSort, { ascending: safeDir }).range(from, from + limit - 1)

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    sessions:    data ?? [],
    count:       count ?? 0,
    page,
    limit,
    total_pages: Math.max(1, Math.ceil((count ?? 0) / limit)),
    stats,
  })
}

export async function DELETE(req: NextRequest) {
  const supabase = createServiceClient()
  const raw = req.nextUrl.searchParams.get("ids") ?? ""
  const ids = raw.split(",").map(id => id.trim()).filter(Boolean)

  if (!ids.length) {
    return NextResponse.json({ ok: false, error: "No IDs provided" }, { status: 400 })
  }

  const { error } = await supabase
    .from("video_sessions")
    .delete()
    .in("id", ids)

  if (error) {
    console.error("[v0] DELETE video_sessions error:", error.message)
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true, deleted: ids.length })
}

export async function PATCH(req: NextRequest) {
  const supabase = createServiceClient()
  const id = req.nextUrl.searchParams.get("id")
  if (!id) return NextResponse.json({ ok: false, error: "Missing id" }, { status: 400 })
  const body = await req.json()
  const { error } = await supabase.from("video_sessions").update(body).eq("id", id)
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
