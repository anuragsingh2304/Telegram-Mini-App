import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

// ── GET /api/video?id=<session_id> ────────────────────────────────────────────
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
    console.log("[v0] Fetching related videos for user:", data.user_telegram_id)
    const { data: relatedData, error: relatedError } = await supabase
      .from("video_sessions")
      .select("id, title, poster, quality, duration, size")
      .eq("user_telegram_id", data.user_telegram_id)
      .gt("expires_at", new Date().toISOString())
      .neq("id", id)
      .order("created_at", { ascending: false })
      .limit(10)

    if (relatedError) {
      console.error("[v0] Related videos fetch error:", relatedError.message)
    } else {
      console.log("[v0] Related videos found:", relatedData?.length ?? 0)
      related = relatedData ?? []
    }
  } else {
    console.log("[v0] No user_telegram_id on this session, skipping related videos")
  }

  return Response.json({
    id:              data.id,
    stream_url:      data.stream_url,
    download_url:    data.download_url ?? null,
    title:           data.title,
    poster:          data.poster ?? null,
    size:            data.size ?? null,
    duration:        data.duration ?? null,
    quality:         data.quality ?? null,
    // Quality map — e.g. { "360p": "...", "480p": "...", "720p": "..." }
    all_stream_urls: (data.all_stream_urls as Record<string, string>) ?? {},
    // Original Terabox share URL shown as "Open in Terabox"
    channel_url:     data.channel_url ?? null,
    // Related videos from the same user
    related,
  })
}
