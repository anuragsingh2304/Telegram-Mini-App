import { createClient } from "@supabase/supabase-js"

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
  return createClient(url, key, { auth: { persistSession: false } })
}

async function sendTelegramMessage(
  token: string,
  chatId: number,
  text: string,
  parseMode = "HTML",
) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: parseMode }),
  })
  return res.json()
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { broadcast_id, message, target_type, target_telegram_ids } = body

    if (!message?.trim()) {
      return Response.json({ ok: false, error: "Message is required" }, { status: 400 })
    }

    const supabase = getSupabase()

    // Get bot token
    const { data: botData, error: botErr } = await supabase
      .from("bot_settings")
      .select("bot_token")
      .not("bot_token", "is", null)
      .neq("bot_token", "")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (botErr || !botData?.bot_token) {
      return Response.json({ ok: false, error: "No bot token configured. Save your bot token in Bot Settings first." }, { status: 400 })
    }

    const token = botData.bot_token

    // Get target telegram users
    let telegramIds: number[] = []

    if (target_type === "specific" && Array.isArray(target_telegram_ids) && target_telegram_ids.length > 0) {
      telegramIds = target_telegram_ids
    } else {
      // All registered telegram users
      const { data: users, error: usersErr } = await supabase
        .from("telegram_users")
        .select("telegram_id")
      if (usersErr) {
        return Response.json({ ok: false, error: "Failed to fetch users: " + usersErr.message }, { status: 500 })
      }
      telegramIds = (users ?? []).map((u: { telegram_id: number }) => u.telegram_id)
    }

    if (telegramIds.length === 0) {
      // Update broadcast status to reflect 0 users
      if (broadcast_id) {
        await supabase.from("broadcasts").update({
          status: "sent",
          sent_count: 0,
          sent_at: new Date().toISOString(),
        }).eq("id", broadcast_id)
      }
      return Response.json({ ok: true, sent: 0, failed: 0, message: "No telegram users found. Users need to /start the bot first." })
    }

    // Send to all users — batch with small delay to avoid rate limits
    let sent = 0
    let failed = 0

    for (const chatId of telegramIds) {
      try {
        const result = await sendTelegramMessage(token, chatId, message)
        if (result.ok) {
          sent++
        } else {
          failed++
          console.error(`[v0] Failed to send to ${chatId}:`, result.description)
        }
      } catch (err) {
        failed++
        console.error(`[v0] Error sending to ${chatId}:`, err)
      }
      // Respect Telegram rate limit: 30 messages/sec
      if (sent + failed < telegramIds.length) {
        await new Promise(r => setTimeout(r, 35))
      }
    }

    // Update broadcast record with real sent/failed counts
    if (broadcast_id) {
      await supabase.from("broadcasts").update({
        status: "sent",
        sent_count: sent,
        failed_count: failed,
        sent_at: new Date().toISOString(),
      }).eq("id", broadcast_id)
    }

    return Response.json({ ok: true, sent, failed, total: telegramIds.length })
  } catch (err) {
    console.error("[v0] Broadcast API error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}

export const runtime = "nodejs"
export const maxDuration = 60
