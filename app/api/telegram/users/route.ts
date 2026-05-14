import { createClient } from "@supabase/supabase-js"

// Service-role client so RLS is bypassed — telegram_users have no admin_user_id
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const limit  = parseInt(searchParams.get("limit")  || "100")
    const offset = parseInt(searchParams.get("offset") || "0")

    const supabase = getSupabase()

    const { data, error, count } = await supabase
      .from("telegram_users")
      .select("*", { count: "exact" })
      .order("joined_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      console.error("[v0] telegram_users fetch error:", error.message)
      return Response.json({ ok: false, error: error.message }, { status: 400 })
    }

    return Response.json({ ok: true, users: data, count, total: count })
  } catch (err) {
    console.error("[v0] Telegram users API error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}

export const runtime = "nodejs"
