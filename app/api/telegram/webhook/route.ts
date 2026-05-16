import { createClient } from "@supabase/supabase-js"
import {
  isTeraboxUrl,
  extractAllTeraboxUrls,
  resolveTeraboxLink,
  buildTeraboxMessage,
  getBestStreamUrl,
  generateSessionId,
} from "@/lib/terabox"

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
  entities?: { type: string; offset: number; length: number }[]
}

interface TelegramChatJoinRequest {
  chat: { id: number; title: string; type: string }
  from: TelegramUser
  date: number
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
  chat_join_request?: TelegramChatJoinRequest
}

interface Sponsor {
  id: string
  name: string
  url: string
  type: string
  visibility: string
  is_required: boolean
  chat_id: number | null
  join_message: string | null
  auto_approve_requests: boolean
  greeting_message: string | null
}

// ── service-role Supabase client ─────────────────────────────────────────────
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Supabase env vars missing")
  return createClient(url, key, { auth: { persistSession: false } })
}

// ── fetch bot config ──────────────────────────────────────────────────────────
async function getBotConfig(supabase: ReturnType<typeof createClient>): Promise<{
  token: string
  welcome: string
  bot_username: string
  mini_app_url: string
  web_app_url: string
  terabox_api_key: string | null
  autodelete_minutes: number
} | null> {
  const { data: botData } = await supabase
    .from("bot_settings")
    .select("bot_token, bot_username, mini_app_url, web_app_url, webhook_url")
    .not("bot_token", "is", null)
    .neq("bot_token", "")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (!botData?.bot_token) return null

  const { data: appData } = await supabase
    .from("app_settings")
    .select("welcome_message, terabox_api_key, autodelete_minutes")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  // Derive web_app_url from webhook_url if not explicitly set
  let webAppUrl = botData.web_app_url || ""
  if (!webAppUrl && botData.webhook_url) {
    try { webAppUrl = new URL(botData.webhook_url).origin } catch {}
  }

  // Derive bot_username from mini_app_url if not stored directly
  // mini_app_url format: https://t.me/BOT_USERNAME/APP_SHORT_NAME
  let botUsername = botData.bot_username || ""
  if (!botUsername && botData.mini_app_url) {
    const m = botData.mini_app_url.match(/t\.me\/([^/?]+)/)
    if (m) botUsername = m[1]
  }

  return {
    token:              botData.bot_token,
    bot_username:       botUsername,
    mini_app_url:       botData.mini_app_url || "",
    web_app_url:        webAppUrl,
    welcome:            appData?.welcome_message || "Welcome! You have successfully started the bot.",
    terabox_api_key:    appData?.terabox_api_key ?? null,
    autodelete_minutes: (appData as { autodelete_minutes?: number } | null)?.autodelete_minutes ?? 30,
  }
}

// ── fetch active required sponsors ───────────────────────────────────────────
async function getActiveSponsors(supabase: ReturnType<typeof createClient>): Promise<Sponsor[]> {
  const { data } = await supabase
    .from("sponsors")
    .select("id, name, url, type, visibility, is_required, chat_id, join_message, auto_approve_requests, greeting_message")
    .eq("is_active", true)
    .eq("is_required", true)
    .order("created_at", { ascending: true })
  return (data as Sponsor[]) ?? []
}

// ── check membership — 3 states ───────────────────────────────────────────────
// "member"       — confirmed joined
// "not_member"   — confirmed NOT joined
// "unverifiable" — bot not admin / no chat_id (cannot check programmatically)
async function checkMembership(
  token: string,
  chatId: number,
  userId: number,
): Promise<"member" | "not_member" | "unverifiable"> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getChatMember`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, user_id: userId }),
    })
    const json = await res.json()
    if (!json.ok) {
      console.error(`[v0] getChatMember failed for ${chatId}:`, json.description)
      return "unverifiable"
    }
    const status: string = json.result?.status ?? "left"
    return ["member", "administrator", "creator"].includes(status) ? "member" : "not_member"
  } catch (err) {
    console.error("[v0] getChatMember network error:", err)
    return "unverifiable"
  }
}

// ── get pending sponsors ──────────────────────────────────────────────────────
// onVerify=true → trust user for unverifiable sponsors (clicked Verify button)
async function getPendingSponsors(
  token: string,
  sponsors: Sponsor[],
  userId: number,
  onVerify = false,
): Promise<Sponsor[]> {
  const pending: Sponsor[] = []
  for (const sponsor of sponsors) {
    if (!sponsor.chat_id) {
      // No chat_id — can only show on first message; trust on Verify
      if (!onVerify) pending.push(sponsor)
      continue
    }
    const status = await checkMembership(token, sponsor.chat_id, userId)
    if (status === "member") continue
    if (status === "unverifiable") {
      // Bot not admin — trust on Verify, show on first message
      if (!onVerify) pending.push(sponsor)
    } else {
      // Confirmed not a member
      pending.push(sponsor)
    }
  }
  return pending
}

// ── send a message via Bot API ────────────────────────────────────────────────
async function sendMessage(
  token: string,
  chatId: number,
  text: string,
  options: Record<string, unknown> = {},
) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", ...options }),
  })
  const json = await res.json()
  if (!json.ok) console.error("[v0] sendMessage failed:", json.description)
  return json
}

// ── send a photo with caption via Bot API ─────────────────────────────────────
async function sendPhoto(
  token: string,
  chatId: number,
  photoUrl: string,
  caption: string,
  options: Record<string, unknown> = {},
) {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      photo: photoUrl,
      caption,
      parse_mode: "HTML",
      ...options,
    }),
  })
  const json = await res.json()
  if (!json.ok) {
    console.error("[v0] sendPhoto failed:", json.description)
    // Fallback to plain text message if photo fails
    return sendMessage(token, chatId, caption, options)
  }
  return json
}

// ── send the sponsor wall message with inline buttons ─────────────────────────
async function sendSponsorWall(
  token: string,
  chatId: number,
  pending: Sponsor[],
) {
  // Build message text
  const lines: string[] = [
    "🔒 <b>Join Required Channels</b>",
    "",
    "To access this content, please join the following:",
    "",
  ]
  pending.forEach((s, i) => {
    const icon = s.type === "channel" ? "📢" : "👥"
    const lock = s.visibility === "private" ? "🔐" : "🌐"
    lines.push(`${i + 1}. ${icon} ${lock} <b>${s.name}</b>`)
    if (s.join_message) lines.push(`   <i>${s.join_message}</i>`)
  })
  lines.push("")
  lines.push("After joining, press the <b>✅ I've Joined</b> button below.")

  // Build inline keyboard — one row per sponsor + verify button at bottom
  const sponsorRows = pending.map((s) => [
    { text: `Join ${s.name}`, url: s.url },
  ])
  const keyboard = {
    inline_keyboard: [
      ...sponsorRows,
      [{ text: "✅ I've Joined — Verify", callback_data: "verify_sponsors" }],
    ],
  }

  return sendMessage(token, chatId, lines.join("\n"), {
    reply_markup: keyboard,
  })
}

// ── approve join request ──────────────────────────────────────────────────────
async function approveChatJoinRequest(token: string, chatId: number, userId: number) {
  const res = await fetch(`https://api.telegram.org/bot${token}/approveChatJoinRequest`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, user_id: userId }),
  })
  const json = await res.json()
  if (!json.ok) console.error("[v0] approveChatJoinRequest failed:", json.description)
  return json.ok
}

// ── answer callback query (removes loading spinner on button) ─────────────────
async function answerCallbackQuery(token: string, callbackQueryId: string, text?: string) {
  await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text, show_alert: false }),
  })
}

// ── upsert telegram user ──────────────────────────────────────────────────────
async function upsertUser(supabase: ReturnType<typeof createClient>, from: TelegramUser) {
  const now = new Date().toISOString()
  const { error } = await supabase.from("telegram_users").upsert(
    {
      telegram_id: from.id,
      username: from.username ?? null,
      first_name: from.first_name,
      last_name: from.last_name ?? null,
      is_bot: from.is_bot ?? false,
      is_premium: from.is_premium ?? false,
      language_code: from.language_code ?? null,
      last_active_at: now,
      last_interaction: now,
    },
    { onConflict: "telegram_id" },
  )
  if (error) console.error("[v0] upsertUser error:", error.message)
}

// ── check if user is new ──────────────────────────────────────────────────────
async function isNewUser(supabase: ReturnType<typeof createClient>, telegramId: number) {
  const { data } = await supabase
    .from("telegram_users")
    .select("id")
    .eq("telegram_id", telegramId)
    .maybeSingle()
  return !data
}

// ── delete a bot message ──────────────────────────────────────────────────────
async function deleteMessage(token: string, chatId: number, messageId: number) {
  await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
  })
}

// ── main POST handler ─────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const body: TelegramUpdate = await req.json()

    const supabase = getSupabase()

    // ── 1. Handle chat_join_request (private channel auto-approve) ────────────
    if (body.chat_join_request) {
      const joinReq = body.chat_join_request
      const from = joinReq.from
      await upsertUser(supabase, from)

      const { data: sponsor } = await supabase
        .from("sponsors")
        .select("auto_approve_requests, greeting_message")
        .eq("chat_id", joinReq.chat.id)
        .eq("is_active", true)
        .maybeSingle()

      if (sponsor?.auto_approve_requests) {
        const config = await getBotConfig(supabase)
        if (config) {
          const approved = await approveChatJoinRequest(config.token, joinReq.chat.id, from.id)
          if (approved && sponsor.greeting_message) {
            const name = [from.first_name, from.last_name].filter(Boolean).join(" ")
            const text = sponsor.greeting_message
              .replace(/\{name\}/gi, name)
              .replace(/\{first_name\}/gi, from.first_name)
              .replace(/\{chat\}/gi, joinReq.chat.title)
            await sendMessage(config.token, from.id, text)
          }
        }
      }
      return Response.json({ ok: true })
    }

    // ── 2. Handle callback_query (user pressed "Verify" inline button) ────────
    if (body.callback_query) {
      const cq    = body.callback_query
      const from  = cq.from
      const chatId = cq.message?.chat.id ?? from.id

      await upsertUser(supabase, from)

      const config = await getBotConfig(supabase)
      if (!config) return Response.json({ ok: true })

      if (cq.data === "verify_sponsors") {
        await answerCallbackQuery(config.token, cq.id, "Checking memberships...")

        const allSponsors = await getActiveSponsors(supabase)
        if (allSponsors.length === 0) {
          // No sponsors configured — let user through
          if (cq.message?.message_id) await deleteMessage(config.token, chatId, cq.message.message_id)
          await sendMessage(config.token, chatId,
            "✅ <b>Verified!</b> You can now access the content." +
            (config.mini_app_url ? `\n\nOpen: ${config.mini_app_url}` : ""),
          )
          return Response.json({ ok: true })
        }

        // onVerify=true — trust user for sponsors we cannot check programmatically
        const pending = await getPendingSponsors(config.token, allSponsors, from.id, true)

        if (pending.length === 0) {
          // All joined — delete sponsor wall and send success
          if (cq.message?.message_id) await deleteMessage(config.token, chatId, cq.message.message_id)
          await sendMessage(config.token, chatId,
            "✅ <b>All done!</b> You have joined all required channels.\n\nYou can now access the content." +
            (config.mini_app_url ? `\n\n<a href="${config.mini_app_url}">Open App</a>` : ""),
          )
        } else {
          // Still pending — resend updated sponsor wall
          if (cq.message?.message_id) await deleteMessage(config.token, chatId, cq.message.message_id)
          await sendSponsorWall(config.token, chatId, pending)
          await answerCallbackQuery(config.token, cq.id, `Still need to join ${pending.length} channel${pending.length !== 1 ? "s" : ""}`)
        }
      }

      return Response.json({ ok: true })
    }

    // ── 3. Handle regular messages ────────────────────────────────────────────
    if (!body.message?.from) return Response.json({ ok: true })

    const message = body.message
    const from    = message.from
    const chatId  = message.chat.id
    const text    = message.text ?? ""

    // Skip bot messages
    if (from.is_bot) return Response.json({ ok: true })

    await upsertUser(supabase, from)

    const config = await getBotConfig(supabase)
    if (!config) {
      console.error("[v0] No bot config found — save token in Admin > Bot Settings")
      return Response.json({ ok: true })
    }

    const newUser = await isNewUser(supabase, from.id)

    // ── /start ─────────────────────────────────────────────────────────────────
    if (text === "/start" || text.startsWith("/start ")) {
      // Check for link shortener parameter: /start link_SHORTCODE
      const startParam = text.split(" ")[1] || ""
      
      if (startParam.startsWith("link_")) {
        const shortCode = startParam.replace("link_", "")
        
        // Fetch link data from database
        const { data: linkData } = await supabase
          .from("shortened_links")
          .select("id, short_code, bot_message, bot_button_text, is_active")
          .eq("short_code", shortCode)
          .eq("is_active", true)
          .single()
        
        if (linkData) {
          // Increment bot clicks
          await supabase.rpc("increment_bot_clicks", { link_id: linkData.id })

          // Build button URL using the same config already fetched above.
          // Use mini_app_url (t.me/BOT/APP) — same format as Watch/Download buttons.
          // Fallback to web_app domain URL if mini_app_url not set.
          type LinkButton =
            | { text: string; url: string }
            | { text: string; web_app: { url: string } }

          let linkButton: LinkButton | null = null

          if (config.mini_app_url) {
            const tmeBase = config.mini_app_url.replace(/\/$/, "")
            linkButton = {
              text: linkData.bot_button_text || "Go to Destination",
              url: `${tmeBase}?startapp=go_${shortCode}`,
            }
          } else if (config.web_app_url) {
            try {
              const origin = new URL(config.web_app_url).origin
              linkButton = {
                text: linkData.bot_button_text || "Go to Destination",
                web_app: { url: `${origin}/?startapp=go_${shortCode}` },
              }
            } catch {}
          }

          const keyboard = linkButton
            ? { inline_keyboard: [[linkButton]] }
            : undefined

          const AUTO_DELETE_NOTICE =
            `\n\n⚠️ <i>This link will expire in <b>${config.autodelete_minutes} minute${config.autodelete_minutes !== 1 ? "s" : ""}</b>.</i>\n` +
            "<i>Please save or download before it expires.</i>"

          // Escape plain-text bot_message before mixing with HTML tags
          const rawMsg = linkData.bot_message || "Click the button below to continue."
          const safeMsg = rawMsg
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")

          // Send message + capture message_id for auto-delete in 30 minutes
          const sentLink = await sendMessage(
            config.token,
            chatId,
            safeMsg + AUTO_DELETE_NOTICE,
            { reply_markup: keyboard },
          )

          // Queue this message for deletion after 30 minutes
          const linkMsgId = sentLink?.result?.message_id
          if (linkMsgId) {
            await supabase.from("link_delete_queue").insert({
              chat_id:        chatId,
              bot_message_id: Number(linkMsgId),
              short_code:     shortCode,
              delete_at:      new Date(Date.now() + config.autodelete_minutes * 60 * 1000).toISOString(),
            })
          }

          return Response.json({ ok: true })
        }
        // If link not found, continue to normal welcome
      }
      
      const name = [from.first_name, from.last_name].filter(Boolean).join(" ")
      const welcomeText = config.welcome
        .replace(/\{name\}/gi, name)
        .replace(/\{first_name\}/gi, from.first_name)
        .replace(/\{username\}/gi, from.username ? `@${from.username}` : from.first_name)

      const greeting = newUser ? welcomeText : `Welcome back, <b>${name}</b>!`

      // After welcome, also run sponsor check
      await sendMessage(config.token, chatId, greeting)

      const allSponsors = await getActiveSponsors(supabase)
      if (allSponsors.length > 0) {
        const pending = await getPendingSponsors(config.token, allSponsors, from.id)
        if (pending.length > 0) {
          await sendSponsorWall(config.token, chatId, pending)
        }
      }

      return Response.json({ ok: true })
    }

    // ── /help ─────────────────────────────────────────────────────────────────
    if (text === "/help") {
      await sendMessage(config.token, chatId,
        "ℹ️ <b>Available Commands</b>\n\n" +
        "/start — Start the bot\n" +
        "/help — Show this help message",
      )
      return Response.json({ ok: true })
    }

    // ── Any other message (URL, text, etc.) → check sponsors first ────────────
    const allSponsors = await getActiveSponsors(supabase)

    if (allSponsors.length > 0) {
      const pending = await getPendingSponsors(config.token, allSponsors, from.id)
      if (pending.length > 0) {
        // Show sponsor wall — do NOT process the message until user joins
        await sendSponsorWall(config.token, chatId, pending)
        return Response.json({ ok: true })
      }
    }

    // ── All sponsors joined — process the message ─────────────────────────────

    // ── Terabox URLs detected ─────────────────────────────────────────────────
    if (isTeraboxUrl(text)) {
      // Extract every unique /s/ link from the message (supports 50+ links)
      const teraUrls = extractAllTeraboxUrls(text)

      // Send single processing indicator for the entire batch
      const processingMsg = await sendMessage(
        config.token,
        chatId,
        teraUrls.length > 1
          ? `⏳ <b>Processing ${teraUrls.length} Terabox links...</b>\n\nPlease wait.`
          : "⏳ <b>Processing your Terabox link...</b>\n\nPlease wait.",
      )

      let anySuccess = false

      for (const teraUrl of teraUrls) {
        try {
          const result = await resolveTeraboxLink(teraUrl, config.terabox_api_key)

          if (result.status !== "success" || !result.list?.length) {
            await sendMessage(
              config.token,
              chatId,
              `❌ <b>Could not resolve:</b> <code>${teraUrl}</code>\n\nLink may be expired or invalid.`,
            )
            continue
          }

          anySuccess = true

          // Each file gets its own message with Watch + Download buttons
          for (const file of result.list) {
            const caption = buildTeraboxMessage(file)

            // Telegram inline keyboard supports two button types:
            // { text, url }             — plain URL, opens browser
            // { text, web_app: { url } } — opens mini app with start_param injected
            type TgButton = { text: string; url?: string; web_app?: { url: string } }
            const keyboard: TgButton[][] = []

            const streamUrl = getBestStreamUrl(file.fast_stream_url ?? {})

            // ── Always create a session so both Watch and Download work ────────
            // Even if there is no stream URL we still need a session for the
            // Download web_app button to resolve the download_url.
            let sessionId: string | null = null
            const hasDownload = !!file.normal_dlink
            const hasStream   = !!streamUrl

            if (hasStream || hasDownload) {
              sessionId = generateSessionId()
              const expiresAt = new Date(Date.now() + config.autodelete_minutes * 60 * 1000).toISOString()
              const { error: sessionErr } = await supabase
                .from("video_sessions")
                .insert({
                  id:               sessionId,
                  stream_url:       streamUrl ?? "",
                  download_url:     file.normal_dlink || null,
                  title:            file.name,
                  poster:           file.thumbnail || null,
                  size:             file.size_formatted || null,
                  duration:         file.duration || null,
                  quality:          file.quality || null,
                  all_stream_urls:  file.fast_stream_url ?? {},
                  channel_url:      teraUrl,
                  user_telegram_id: from.id,
                  chat_id:          chatId,
                  expires_at:       expiresAt,
                  bot_message_ids:  [],   // filled below after messages are sent
                })
              if (sessionErr) {
                console.error("[v0] session insert failed:", sessionErr.message)
                sessionId = null
              }
            }

            // ── Build Watch + Download buttons in ONE row (side by side) ─────
            // Telegram renders buttons in the same inner array as columns.
            const row: TgButton[] = []

            if (hasStream && sessionId && config.mini_app_url) {
              const tmeBase = config.mini_app_url.replace(/\/$/, "")
              row.push({ text: "▶ Watch", url: `${tmeBase}?startapp=${sessionId}` })
            } else if (hasStream && sessionId && config.web_app_url) {
              const origin = new URL(config.web_app_url).origin
              row.push({ text: "▶ Watch", web_app: { url: `${origin}/?startapp=${sessionId}` } })
            }

            if (hasDownload && sessionId && config.mini_app_url) {
              const tmeBase = config.mini_app_url.replace(/\/$/, "")
              row.push({ text: "⬇ Download", url: `${tmeBase}?startapp=dl_${sessionId}` })
            } else if (hasDownload && sessionId && config.web_app_url) {
              const origin = new URL(config.web_app_url).origin
              row.push({ text: "⬇ Download", web_app: { url: `${origin}/download?startapp=${sessionId}` } })
            } else if (hasDownload && !sessionId) {
              row.push({ text: "⬇ Download", url: file.normal_dlink })
            }

            if (row.length > 0) keyboard.push(row)

            const replyMarkup = keyboard.length > 0
              ? { inline_keyboard: keyboard as unknown as { text: string; url: string }[][] }
              : undefined

            // Send the message and capture its message_id for later auto-delete
            let sentMsgId: number | null = null
            if (file.thumbnail) {
              const sent = await sendPhoto(config.token, chatId, file.thumbnail, caption, { reply_markup: replyMarkup })
              sentMsgId = sent?.result?.message_id ?? null
            } else {
              const sent = await sendMessage(config.token, chatId, caption, { reply_markup: replyMarkup })
              sentMsgId = sent?.result?.message_id ?? null
            }

            // Store the message_id so the auto-delete cron can remove it from chat.
            // Cast to Number() to guarantee bigint-compatible integer — not string.
            if (sessionId && sentMsgId) {
              await supabase
                .from("video_sessions")
                .update({ bot_message_ids: [Number(sentMsgId)] })
                .eq("id", sessionId)
            }
          }

          // Folder ZIP button when share contains multiple files
          if (result.total_files > 1 && result.folder_zip_dlink) {
            await sendMessage(
              config.token,
              chatId,
              `📁 <b>Folder — ${result.total_files} files</b>`,
              {
                reply_markup: {
                  inline_keyboard: [[
                    { text: "⬇ Download All (ZIP)", url: result.folder_zip_dlink },
                  ]],
                },
              },
            )
          }
        } catch (teraErr) {
          console.error("[v0] Terabox resolve error for", teraUrl, teraErr)
          await sendMessage(
            config.token,
            chatId,
            `❌ <b>Failed to process:</b> <code>${teraUrl}</code>`,
          )
        }
      }

      // Delete the processing indicator once all links are handled
      if (processingMsg?.result?.message_id) {
        await deleteMessage(config.token, chatId, processingMsg.result.message_id)
      }

      if (!anySuccess) {
        await sendMessage(
          config.token,
          chatId,
          "❌ <b>None of the Terabox links could be resolved.</b>\n\nLinks may be expired or invalid.",
        )
      }

      return Response.json({ ok: true })
    }

    // ── Non-Terabox URL or plain message ──────────────────────────────────────
    const hasUrl = message.entities?.some(e => e.type === "url" || e.type === "text_link")
    if (hasUrl && config.mini_app_url) {
      await sendMessage(config.token, chatId,
        "✅ <b>Access granted!</b>\n\nOpen the app to watch:",
        {
          reply_markup: {
            inline_keyboard: [[
              { text: "📱 Open App", web_app: { url: config.mini_app_url } },
            ]],
          },
        },
      )
      return Response.json({ ok: true })
    }

    // Generic fallback
    await sendMessage(
      config.token,
      chatId,
      "Send a Terabox link to get stream and download links, or use /help for available commands.",
    )

    return Response.json({ ok: true })
  } catch (err) {
    console.error("[v0] Telegram webhook error:", err)
    return Response.json({ ok: true })
  }
}

export const runtime = "nodejs"
export const maxDuration = 30
