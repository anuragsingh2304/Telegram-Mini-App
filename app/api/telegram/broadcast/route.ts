import { createClient } from "@supabase/supabase-js"

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  )
}

const BATCH_SIZE     = 25   // send 25 messages in parallel
const BATCH_DELAY_MS = 1050 // ~1 second between batches → stays under Telegram's 30 msg/sec limit

async function sendTelegramMessage(
  token:      string,
  chatId:     number,
  text:       string,
  parseMode:  string = "HTML",
  mediaType?: string | null,
  mediaUrl?:  string | null,
  buttons?:   { id: string; text: string; url: string }[],
): Promise<{ ok: boolean; description?: string }> {
  try {
    const replyMarkup =
      buttons && buttons.length > 0
        ? { inline_keyboard: [buttons.map(b => ({ text: b.text, url: b.url }))] }
        : undefined

    let method = "sendMessage"
    let bodyObj: Record<string, unknown> = {
      chat_id:    chatId,
      parse_mode: parseMode,
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    }

    if (mediaType === "image" && mediaUrl) {
      method  = "sendPhoto"
      bodyObj = { ...bodyObj, photo: mediaUrl, caption: text }
    } else if (mediaType === "video" && mediaUrl) {
      method  = "sendVideo"
      bodyObj = { ...bodyObj, video: mediaUrl, caption: text }
    } else {
      bodyObj = { ...bodyObj, text }
    }

    const res  = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(bodyObj),
    })
    return res.json()
  } catch (e) {
    return { ok: false, description: String(e) }
  }
}

// Send one batch in parallel, return { sent, failed }
async function sendBatch(
  token:     string,
  chatIds:   number[],
  text:      string,
  parseMode: string,
  mediaType?: string | null,
  mediaUrl?:  string | null,
  buttons?:   { id: string; text: string; url: string }[],
): Promise<{ sent: number; failed: number }> {
  const results = await Promise.all(
    chatIds.map(id => sendTelegramMessage(token, id, text, parseMode, mediaType, mediaUrl, buttons)),
  )
  let sent = 0, failed = 0
  for (const r of results) {
    if (r.ok) sent++
    else {
      failed++
      // 403 = user blocked bot, 400 = chat not found — both are permanent, not retried
      if (r.description && !r.description.includes("blocked") && !r.description.includes("chat not found")) {
        console.error(`[broadcast] Telegram error: ${r.description}`)
      }
    }
  }
  return { sent, failed }
}

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const { broadcast_id, message, target_type, target_telegram_ids, media_type, media_url, buttons } = body

    if (!message?.trim()) {
      return Response.json({ ok: false, error: "Message is required" }, { status: 400 })
    }

    const supabase = getSupabase()

    // ── Bot token ────────────────────────────────────────────────────────────
    const { data: botData, error: botErr } = await supabase
      .from("bot_settings")
      .select("bot_token")
      .not("bot_token", "is", null)
      .neq("bot_token", "")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (botErr || !botData?.bot_token) {
      return Response.json(
        { ok: false, error: "No bot token configured. Save your bot token in Bot Settings first." },
        { status: 400 },
      )
    }

    const token = botData.bot_token

    // ── Target users ─────────────────────────────────────────────────────────
    let telegramIds: number[] = []

    if (target_type === "specific" && Array.isArray(target_telegram_ids) && target_telegram_ids.length > 0) {
      telegramIds = target_telegram_ids.map(Number).filter(Boolean)
    } else {
      // Fetch ALL users — paginate to handle large tables
      let page = 0
      const PAGE = 1000
      while (true) {
        const { data: users, error: usersErr } = await supabase
          .from("telegram_users")
          .select("telegram_id")
          .range(page * PAGE, (page + 1) * PAGE - 1)

        if (usersErr) {
          return Response.json({ ok: false, error: "Failed to fetch users: " + usersErr.message }, { status: 500 })
        }
        if (!users || users.length === 0) break
        telegramIds.push(...users.map((u: { telegram_id: number }) => Number(u.telegram_id)))
        if (users.length < PAGE) break
        page++
      }
    }

    if (telegramIds.length === 0) {
      if (broadcast_id) {
        await supabase.from("broadcasts").update({
          status:     "sent",
          sent_count: 0,
          sent_at:    new Date().toISOString(),
        }).eq("id", broadcast_id)
      }
      return Response.json({
        ok:      true,
        sent:    0,
        failed:  0,
        total:   0,
        message: "No telegram users found. Users need to /start the bot first.",
      })
    }

    // ── Batch send ───────────────────────────────────────────────────────────
    // Split into chunks of BATCH_SIZE and send each chunk in parallel.
    // Wait BATCH_DELAY_MS between chunks to stay under Telegram rate limits.
    let sent = 0, failed = 0

    for (let i = 0; i < telegramIds.length; i += BATCH_SIZE) {
      const chunk = telegramIds.slice(i, i + BATCH_SIZE)
      const result = await sendBatch(token, chunk, message, "HTML", media_type, media_url, buttons)
      sent   += result.sent
      failed += result.failed

      // Delay between batches (not after the last one)
      if (i + BATCH_SIZE < telegramIds.length) {
        await new Promise(r => setTimeout(r, BATCH_DELAY_MS))
      }
    }

    // ── Update broadcast record ──────────────────────────────────────────────
    if (broadcast_id) {
      await supabase.from("broadcasts").update({
        status:       "sent",
        sent_count:   sent,
        failed_count: failed,
        sent_at:      new Date().toISOString(),
      }).eq("id", broadcast_id)
    }

    console.log(`[broadcast] Done. Sent: ${sent}, Failed: ${failed}, Total: ${telegramIds.length}`)
    return Response.json({ ok: true, sent, failed, total: telegramIds.length })
  } catch (err) {
    console.error("[broadcast] Unhandled error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}

export const runtime    = "nodejs"
export const maxDuration = 300  // 5 min — enough for 1613 users in batches
