import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

// ── POST /api/video?id=<session_id> — record a view ──────────────────────────
// Called by the watch page once per session load (fire-and-forget with keepalive).
// Uses service role so RLS never blocks the increment.
export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id")?.trim()
  if (!id || !/^[A-Za-z0-9_-]{6,32}$/.test(id)) {
    return Response.json({ ok: false }, { status: 400 })
  }

  const supabase = getSupabase()
  await supabase.rpc("increment_video_views", { p_session_id: id })
  return Response.json({ ok: true })
}
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id")?.trim()

  if (!id || !/^[A-Za-z0-9_-]{6,16}$/.test(id)) {
    return Response.json({ error: "Invalid session ID." }, { status: 400 })
  }

  const supabase = getSupabase()

  // ── 1. Fetch the requested session ──────────────────────────────────────────
  const { data, error } = await supabase
    .from("video_sessions")
    .select("id, stream_url, download_url, title, poster, size, duration, quality, all_stream_urls, channel_url, user_telegram_id, expires_at")
    .eq("id", id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle()

  if (error) {
    console.error("[v0] video session fetch error:", error.message)
    return Response.json({ error: "Server error." }, { status: 500 })
  }

  if (!data) {
    return Response.json({ error: "Video unavailable or link expired." }, { status: 404 })
  }

  // ── 2. Fetch related videos (same user, recent, non-expired, exclude self) ──
  let related: object[] = []
  if (data.user_telegram_id) {
    const { data: relatedData } = await supabase
      .from("video_sessions")
      .select("id, title, poster, quality, duration, size")
      .eq("user_telegram_id", data.user_telegram_id)
      .gt("expires_at", new Date().toISOString())
      .neq("id", id)
      .order("created_at", { ascending: false })
      .limit(10)

    related = relatedData ?? []
  }

  return Response.json({
    id:              data.id,
    // stream_url may be empty string for download-only sessions
    stream_url:      data.stream_url || null,
    download_url:    data.download_url ?? null,
    title:           data.title,
    poster:          data.poster ?? null,
    size:            data.size ?? null,
    duration:        data.duration ?? null,
    quality:         data.quality ?? null,
    all_stream_urls: (data.all_stream_urls as Record<string, string>) ?? {},
    channel_url:     data.channel_url ?? null,
    related,
  })
}
