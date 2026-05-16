import { createClient } from "@supabase/supabase-js"

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const page   = Math.max(1, parseInt(searchParams.get("page")  || "1"))
    const limit  = Math.min(100, Math.max(10, parseInt(searchParams.get("limit") || "25")))
    const offset = (page - 1) * limit
    const search = searchParams.get("search")?.trim() || ""
    const filter = searchParams.get("filter") || "all"
    const sort   = searchParams.get("sort")   || "joined_at"
    const dir    = searchParams.get("dir")    || "desc"

    const supabase = getSupabase()

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayIso = today.toISOString()

    // ── Stats (always run on full table, no filter) ───────────────────────────
    const [
      { count: totalUsers },
      { count: todayRegistered },
      { count: todayActive },
      { count: premiumUsers },
      { count: blockedUsers },
    ] = await Promise.all([
      supabase.from("telegram_users").select("*", { count: "exact", head: true }),
      supabase.from("telegram_users").select("*", { count: "exact", head: true }).gte("joined_at", todayIso),
      supabase.from("telegram_users").select("*", { count: "exact", head: true }).gte("last_active_at", todayIso),
      supabase.from("telegram_users").select("*", { count: "exact", head: true }).eq("is_premium", true),
      supabase.from("telegram_users").select("*", { count: "exact", head: true }).eq("is_blocked", true),
    ])

    const todayInactive = (totalUsers ?? 0) - (todayActive ?? 0)

    // ── Build query ───────────────────────────────────────────────────────────
    let query = supabase
      .from("telegram_users")
      .select("*", { count: "exact" })

    // Search
    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,username.ilike.%${search}%,telegram_id.eq.${isNaN(Number(search)) ? 0 : Number(search)}`
      )
    }

    // Filter
    if (filter === "active_today")  query = query.gte("last_active_at", todayIso)
    if (filter === "inactive")      query = query.lt("last_active_at", todayIso)
    if (filter === "premium")       query = query.eq("is_premium", true)
    if (filter === "blocked")       query = query.eq("is_blocked", true)
    if (filter === "new_today")     query = query.gte("joined_at", todayIso)

    // Sort
    const validSorts = ["joined_at", "last_active_at", "first_name", "telegram_id"]
    const sortCol = validSorts.includes(sort) ? sort : "joined_at"
    query = query.order(sortCol, { ascending: dir === "asc" })

    // Paginate
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error("[v0] telegram_users fetch error:", error.message)
      return Response.json({ ok: false, error: error.message }, { status: 400 })
    }

    return Response.json({
      ok: true,
      users: data ?? [],
      count: count ?? 0,
      page,
      limit,
      total_pages: Math.ceil((count ?? 0) / limit),
      stats: {
        total:           totalUsers    ?? 0,
        today_registered: todayRegistered ?? 0,
        today_active:    todayActive   ?? 0,
        today_inactive:  todayInactive,
        premium:         premiumUsers  ?? 0,
        blocked:         blockedUsers  ?? 0,
      },
    })
  } catch (err) {
    console.error("[v0] Telegram users API error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json()
    const { id, ...updates } = body
    if (!id) return Response.json({ ok: false, error: "Missing id" }, { status: 400 })
    const supabase = getSupabase()
    const { error } = await supabase.from("telegram_users").update(updates).eq("id", id)
    if (error) return Response.json({ ok: false, error: error.message }, { status: 400 })
    return Response.json({ ok: true })
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 })
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const ids = searchParams.get("ids")?.split(",").filter(Boolean)
    if (!ids?.length) return Response.json({ ok: false, error: "No ids" }, { status: 400 })
    const supabase = getSupabase()
    const { error } = await supabase.from("telegram_users").delete().in("id", ids)
    if (error) return Response.json({ ok: false, error: error.message }, { status: 400 })
    return Response.json({ ok: true })
  } catch (err) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 })
  }
}

export const runtime = "nodejs"
