import { createClient } from "@supabase/supabase-js"

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

async function checkChatMember(token: string, chatId: string | number, userId: number) {
  const res = await fetch(
    `https://api.telegram.org/bot${token}/getChatMember`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, user_id: userId }),
    },
  )
  const json = await res.json()
  if (!json.ok) return false
  const status: string = json.result?.status ?? ""
  // member, administrator, creator = joined; left, kicked, restricted = not joined
  return ["member", "administrator", "creator"].includes(status)
}

export async function POST(req: Request) {
  try {
    const { telegram_id } = await req.json()
    if (!telegram_id) {
      return Response.json({ ok: false, error: "telegram_id required" }, { status: 400 })
    }

    const supabase = getSupabase()

    // Get bot token
    const { data: botData } = await supabase
      .from("bot_settings")
      .select("bot_token")
      .not("bot_token", "is", null)
      .neq("bot_token", "")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (!botData?.bot_token) {
      return Response.json({ ok: false, error: "Bot not configured" }, { status: 500 })
    }

    // Get all active required sponsors that have a chat_id set
    const { data: sponsors } = await supabase
      .from("sponsors")
      .select("id, name, url, type, visibility, chat_id, join_message")
      .eq("is_active", true)
      .eq("is_required", true)

    if (!sponsors || sponsors.length === 0) {
      return Response.json({ ok: true, passed: true, pending: [] })
    }

    const pending: typeof sponsors = []

    for (const sponsor of sponsors) {
      // No chat_id → can't verify programmatically, always show as required
      if (!sponsor.chat_id) {
        pending.push(sponsor)
        continue
      }
      // Has chat_id → verify via Telegram getChatMember
      const isMember = await checkChatMember(botData.bot_token, sponsor.chat_id, telegram_id)
      if (!isMember) {
        pending.push(sponsor)
      }
    }

    return Response.json({ ok: true, passed: pending.length === 0, pending })
  } catch (err) {
    console.error("[v0] check-member error:", err)
    return Response.json({ ok: false, error: "Internal error" }, { status: 500 })
  }
}

export const runtime = "nodejs"
