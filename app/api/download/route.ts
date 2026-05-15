import { createClient } from "@supabase/supabase-js"
import { NextRequest } from "next/server"

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

// GET /api/download?id=<session_id>
// Returns download_url, title, size, poster for the download page
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id")?.trim()

  if (!id || !/^[A-Za-z0-9_-]{6,16}$/.test(id)) {
    return Response.json({ error: "Invalid session ID." }, { status: 400 })
  }

  const supabase = getSupabase()

  const { data, error } = await supabase
    .from("video_sessions")
    .select("id, title, download_url, stream_url, poster, size, duration, quality, all_stream_urls, expires_at")
    .eq("id", id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle()

  if (error) {
    return Response.json({ error: "Server error." }, { status: 500 })
  }

  if (!data || (!data.download_url && !data.stream_url)) {
    return Response.json({ error: "Download unavailable or link expired." }, { status: 404 })
  }

  return Response.json({
    id:              data.id,
    title:           data.title,
    download_url:    data.download_url    || null,
    stream_url:      data.stream_url      || null,
    all_stream_urls: (data.all_stream_urls as Record<string, string>) ?? {},
    poster:          data.poster          ?? null,
    size:            data.size            ?? null,
    duration:        data.duration        ?? null,
    quality:         data.quality         ?? null,
  })
}
