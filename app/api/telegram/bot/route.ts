import { createClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"

interface BotSettings {
  bot_token: string
  webhook_url: string
  is_connected: boolean
}

export async function POST(req: Request) {
  try {
    const { bot_token, webhook_url, action } = await req.json()

    if (!bot_token || !webhook_url) {
      return Response.json(
        { ok: false, error: "Bot token and webhook URL required" },
        { status: 400 }
      )
    }

    if (action === "set") {
      // Set Telegram webhook
      const telegramUrl = `https://api.telegram.org/bot${bot_token.trim()}/setWebhook`

      const res = await fetch(telegramUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: webhook_url.trim(),
          allowed_updates: ["message", "callback_query"],
        }),
      })

      const result = await res.json()

      if (!result.ok) {
        return Response.json({
          ok: false,
          error: result.description || "Failed to set webhook",
        })
      }

      return Response.json({
        ok: true,
        message: "Webhook set successfully",
      })
    }

    if (action === "verify") {
      // Verify bot token by calling getMe
      const telegramUrl = `https://api.telegram.org/bot${bot_token.trim()}/getMe`

      const res = await fetch(telegramUrl)
      const result = await res.json()

      if (!result.ok) {
        return Response.json({
          ok: false,
          error: result.description || "Invalid bot token",
        })
      }

      return Response.json({
        ok: true,
        bot: result.result,
      })
    }

    return Response.json({ ok: false, error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("[v0] Bot API error:", error)
    return Response.json(
      { ok: false, error: "Internal server error" },
      { status: 500 }
    )
  }
}
