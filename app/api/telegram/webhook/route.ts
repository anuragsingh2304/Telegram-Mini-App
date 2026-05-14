import { createClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"

interface TelegramUpdate {
  update_id: number
  message?: {
    message_id: number
    from: {
      id: number
      is_bot: boolean
      first_name: string
      last_name?: string
      username?: string
      language_code?: string
    }
    chat: {
      id: number
      type: string
    }
    date: number
    text?: string
  }
  callback_query?: {
    from: {
      id: number
      first_name: string
      username?: string
    }
    data: string
  }
}

export async function POST(req: Request) {
  try {
    const body: TelegramUpdate = await req.json()

    if (!body.message && !body.callback_query) {
      return Response.json({ ok: true })
    }

    const supabase = createClient()

    // Handle /start command
    if (body.message?.text === "/start") {
      const user = body.message.from
      const { data: existing } = await supabase
        .from("telegram_users")
        .select("id")
        .eq("telegram_id", user.id)
        .single()

      if (!existing) {
        // New user - insert into database
        const { error } = await supabase.from("telegram_users").insert([
          {
            telegram_id: user.id,
            username: user.username || null,
            first_name: user.first_name,
            last_name: user.last_name || null,
            is_bot: user.is_bot,
            language_code: user.language_code || null,
            is_premium: false,
          },
        ])

        if (error) {
          console.error("[v0] Error storing telegram user:", error)
          return Response.json({ ok: false, error: error.message })
        }

        console.log(
          `[v0] New Telegram user stored: ${user.first_name} (${user.id})`
        )
      } else {
        // Existing user - update last interaction
        await supabase
          .from("telegram_users")
          .update({ last_interaction: new Date().toISOString() })
          .eq("telegram_id", user.id)
      }
    }

    // Handle regular messages
    if (body.message?.text && body.message?.text !== "/start") {
      const user = body.message.from
      
      // Update user if exists, insert if not
      const { data: existing } = await supabase
        .from("telegram_users")
        .select("id")
        .eq("telegram_id", user.id)
        .single()

      if (!existing) {
        await supabase.from("telegram_users").insert([
          {
            telegram_id: user.id,
            username: user.username || null,
            first_name: user.first_name,
            last_name: user.last_name || null,
            is_bot: user.is_bot,
            language_code: user.language_code || null,
          },
        ])
      } else {
        await supabase
          .from("telegram_users")
          .update({ last_interaction: new Date().toISOString() })
          .eq("telegram_id", user.id)
      }
    }

    return Response.json({ ok: true })
  } catch (error) {
    console.error("[v0] Telegram webhook error:", error)
    return Response.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
