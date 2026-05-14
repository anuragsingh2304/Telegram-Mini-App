import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

// Use service role for webhook (no user auth context)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

interface TelegramUser {
  id: number
  is_bot?: boolean
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface TelegramMessage {
  message_id: number
  from?: TelegramUser
  chat: {
    id: number
    type: string
  }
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

export async function POST(request: NextRequest) {
  try {
    // Check if env vars are set
    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("[Webhook] Missing Supabase credentials")
      return NextResponse.json({ ok: true })
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    const update: TelegramUpdate = await request.json()

    console.log("[Webhook] Received update:", JSON.stringify(update, null, 2))

    // Get user from message or callback query
    const user = update.message?.from || update.callback_query?.from
    if (!user) {
      console.log("[Webhook] No user in update")
      return NextResponse.json({ ok: true })
    }

    // Get bot settings to find admin_user_id
    // We need to match the webhook URL to find which admin owns this bot
    const botToken = request.headers.get("x-telegram-bot-api-secret-token")
    
    // Upsert user data
    const userData = {
      telegram_id: user.id,
      username: user.username || null,
      first_name: user.first_name,
      last_name: user.last_name || null,
      language_code: user.language_code || null,
      is_bot: user.is_bot || false,
      is_premium: user.is_premium || false,
      last_active_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    // Try to find existing user
    const { data: existingUser } = await supabase
      .from("telegram_users")
      .select("id, admin_user_id")
      .eq("telegram_id", user.id)
      .single()

    if (existingUser) {
      // Update existing user
      const { error: updateError } = await supabase
        .from("telegram_users")
        .update(userData)
        .eq("telegram_id", user.id)

      if (updateError) {
        console.error("[Webhook] Error updating user:", updateError)
      } else {
        console.log("[Webhook] Updated user:", user.id, user.first_name)
      }
    } else {
      // Find admin_user_id from bot_settings by matching the webhook path
      // For now, get the first bot_settings entry (single admin scenario)
      const { data: botSettings } = await supabase
        .from("bot_settings")
        .select("user_id")
        .limit(1)
        .single()

      const insertData = {
        ...userData,
        admin_user_id: botSettings?.user_id || null,
        joined_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
      }

      const { error: insertError } = await supabase
        .from("telegram_users")
        .insert([insertData])

      if (insertError) {
        console.error("[Webhook] Error inserting user:", insertError)
      } else {
        console.log("[Webhook] Inserted new user:", user.id, user.first_name)
      }
    }

    // Handle /start command
    const text = update.message?.text
    if (text === "/start") {
      // Get bot token from bot_settings
      const { data: botSettings } = await supabase
        .from("bot_settings")
        .select("bot_token, mini_app_url")
        .limit(1)
        .single()

      if (botSettings?.bot_token) {
        const chatId = update.message?.chat.id
        const welcomeMessage = `Welcome, ${user.first_name}! 🎬\n\nTap the button below to open the Mini App and start watching videos.`
        
        const keyboard = {
          inline_keyboard: [
            [
              {
                text: "🎬 Open Mini App",
                web_app: { url: botSettings.mini_app_url || "https://example.com" }
              }
            ]
          ]
        }

        // Send welcome message
        await fetch(`https://api.telegram.org/bot${botSettings.bot_token}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: welcomeMessage,
            reply_markup: keyboard,
          }),
        })
      }
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("[Webhook] Error:", error)
    return NextResponse.json({ ok: true })
  }
}

// Telegram sends GET to verify webhook
export async function GET() {
  return NextResponse.json({ status: "Webhook is active" })
}
