import { createClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const limit = parseInt(searchParams.get("limit") || "50")
    const offset = parseInt(searchParams.get("offset") || "0")

    const supabase = createClient()

    const { data, error, count } = await supabase
      .from("telegram_users")
      .select("*", { count: "exact" })
      .order("joined_at", { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      return Response.json({ ok: false, error: error.message }, { status: 400 })
    }

    return Response.json({
      ok: true,
      users: data,
      total: count,
    })
  } catch (error) {
    console.error("[v0] Telegram users API error:", error)
    return Response.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
