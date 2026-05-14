import { createClient } from "@supabase/supabase-js"

// ── types ────────────────────────────────────────────────────────────────────
interface TelegramUser {
  id: number
  is_bot: boolean
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface TelegramMessage {
  message_id: number
  from: TelegramUser
  chat: { id: number; type: string }
  date: number
  text?: string
}

interface TelegramUpdate {
  update_id: number
  message?: TelegramMessage
  callback_query?: {
    id: string
    from: TelegramUser
    message?: TelegramMessage
    data?: string
  }
}

// ── service-role Supabase client (no auth session needed) ────────────────────
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Supabase env vars missing")
  return createClient(url, key, { auth: { persistSession: false } })
}

// ── fetch bot token from bot_settings table ──────────────────────────────────
async function getBotToken(supabase: ReturnType<typeof createClient>): Promise<string | null> {
  const { data } = await supabase
    .from("bot_settings")
    .select("bot_token")
    .not("bot_token", "is", null)
    .neq("bot_token", "")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  return data?.bot_token ?? null
}

// ── send a message via Telegram Bot API ─────────────────────────────────────
async function sendMessage(
  token: string,
  chatId: number,
  text: string,
  options: Record<string, unknown> = {},
) {
  const url = `https://api.telegram.org/bot${token}/sendMessage`
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", ...options }),
  })
  const json = await res.json()
  if (!json.ok) {
    console.error("[v0] sendMessage failed:", json.description)
  }
  return json
}

// ── upsert telegram user record ──────────────────────────────────────────────
async function upsertUser(
  supabase: ReturnType<typeof createClient>,
  from: TelegramUser,
) {
  const now = new Date().toISOString()
  const { error } = await supabase
    .from("telegram_users")
    .upsert(
      {
        telegram_id: from.id,
        username: from.username ?? null,
        first_name: from.first_name,
        last_name: from.last_name ?? null,
        is_bot: from.is_bot ?? false,
        is_premium: from.is_premium ?? false,
        language_code: from.language_code ?? null,
        last_interaction: now,
      },
      { onConflict: "telegram_id" },
    )
  if (error) {
    console.error("[v0] upsertUser error:", error.message, error.details)
  }
  return error
}

// ── check if user is new ─────────────────────────────────────────────────────
async function isNewUser(
  supabase: ReturnType<typeof createClient>,
  telegramId: number,
): Promise<boolean> {
  const { data } = await supabase
    .from("telegram_users")
    .select("id")
    .eq("telegram_id", telegramId)
    .maybeSingle()
  return !data
}

// ── main webhook handler ─────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const body: TelegramUpdate = await req.json()
    console.log("[v0] Webhook update received:", JSON.stringify(body).slice(0, 200))

    const message = body.message ?? body.callback_query?.message
    if (!message?.from) {
      return Response.json({ ok: true })
    }

    const supabase = getSupabase()
    const from     = message.from
    const chatId   = message.chat.id
    const text     = message.text ?? ""

    // Always upsert user on every interaction
    const newUser  = await isNewUser(supabase, from.id)
    const upsertErr = await upsertUser(supabase, from)

    if (upsertErr) {
      // Still respond to Telegram even if DB write fails
      console.error("[v0] DB write failed but continuing")
    }

    // Fetch bot token to send replies
    const token = await getBotToken(supabase)
    if (!token) {
      console.error("[v0] No bot token found in bot_settings")
      return Response.json({ ok: true })
    }

    // Handle /start
    if (text === "/start" || text.startsWith("/start ")) {
      const name = [from.first_name, from.last_name].filter(Boolean).join(" ")
      const greeting = newUser
        ? `👋 Welcome, <b>${name}</b>!\n\nYou have successfully started the bot. You are now registered and will receive updates.`
        : `👋 Welcome back, <b>${name}</b>!\n\nGood to see you again.`

      await sendMessage(token, chatId, greeting)
      console.log(`[v0] /start handled for ${name} (${from.id}), newUser=${newUser}`)
      return Response.json({ ok: true })
    }

    // Handle /help
    if (text === "/help") {
      await sendMessage(token, chatId,
        "ℹ️ <b>Available Commands</b>\n\n" +
        "/start — Start the bot\n" +
        "/help — Show this help message",
      )
      return Response.json({ ok: true })
    }

    // Default reply for any other message
    await sendMessage(token, chatId,
      "✅ Message received! Use /help for available commands.",
    )

    return Response.json({ ok: true })
  } catch (err) {
    console.error("[v0] Telegram webhook error:", err)
    // Always return 200 to Telegram so it doesn't retry
    return Response.json({ ok: true })
  }
}

// Telegram requires the webhook endpoint to return 200 quickly
export const runtime = "nodejs"
export const maxDuration = 10
