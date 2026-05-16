import { createClient, createServiceClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  
  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 })
  }

  const supabase = await createClient()

  const { data, error } = await supabase
    .from("shortened_links")
    .select("id, short_code, destination_url, title, description, button_text, bot_message, bot_button_text, is_active")
    .eq("short_code", code)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 })
  }

  if (!data.is_active) {
    return NextResponse.json({ error: "Link is inactive" }, { status: 410 })
  }

  return NextResponse.json(data)
}

// Increment clicks endpoint
export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params
  const body = await request.json().catch(() => ({}))
  const clickType = body.type || "direct" // "bot" | "miniapp" | "direct"

  if (!code) {
    return NextResponse.json({ error: "Missing code" }, { status: 400 })
  }

  // Use service client so RLS doesn't block the write RPCs
  const supabase = createServiceClient()

  // Get the link
  const { data: link } = await supabase
    .from("shortened_links")
    .select("id, user_id")
    .eq("short_code", code)
    .single()

  if (!link) {
    return NextResponse.json({ error: "Link not found" }, { status: 404 })
  }

  // Fire all counters in parallel — don't block response on failures
  await Promise.all([
    // 1. Increment existing click counters on shortened_links
    clickType === "bot"
      ? supabase.rpc("increment_bot_clicks",      { link_id: link.id })
      : clickType === "miniapp"
        ? supabase.rpc("increment_miniapp_clicks", { link_id: link.id })
        : supabase.rpc("increment_link_clicks",    { link_id: link.id }),

    // 2. Record view in link_views table (day-wise)
    supabase.rpc("record_link_view", { p_link_id: link.id, p_type: clickType }),

    // 3. Upsert daily_stats for dashboard graph (if link has a user_id)
    link.user_id
      ? supabase.rpc("upsert_daily_stats", {
          p_user_id: link.user_id,
          p_views:   1,
          p_revenue: 0,   // revenue recalculated on dashboard from CPM
        })
      : Promise.resolve(),
  ])

  return NextResponse.json({ success: true })
}
