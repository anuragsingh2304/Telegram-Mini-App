import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const maxDuration = 60
export const dynamic = "force-dynamic"

// Service-role Supabase client for cron (no cookies needed)
function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("Supabase env vars missing")
  return createClient(url, key, { auth: { persistSession: false } })
}

// Get bot token from bot_settings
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

// Delete a Telegram message
async function deleteMessage(token: string, chatId: number, messageId: number): Promise<boolean> {
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/deleteMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
    })
    const json = await res.json()
    if (!json.ok) {
      // Ignore "message to delete not found" — already deleted or expired
      if (json.description?.includes("message to delete not found")) {
        return true
      }
      console.error(`[v0] deleteMessage failed (${chatId}/${messageId}):`, json.description)
      return false
    }
    return true
  } catch (err) {
    console.error(`[v0] deleteMessage error (${chatId}/${messageId}):`, err)
    return false
  }
}

export async function GET(req: NextRequest) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = req.headers.get("authorization")
  const cronSecret = process.env.CRON_SECRET

  // Allow if CRON_SECRET is not set (for testing) or if it matches
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 })
  }

  const supabase = getSupabase()
  const token = await getBotToken(supabase)

  if (!token) {
    return NextResponse.json({ ok: false, error: "No bot token configured" }, { status: 500 })
  }

  const now = new Date().toISOString()
  const results = {
    link_messages_deleted: 0,
    link_messages_failed: 0,
    video_sessions_deleted: 0,
    video_messages_deleted: 0,
    video_messages_failed: 0,
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 1. PROCESS LINK DELETE QUEUE
  //    Delete bot messages for shortened links that have expired
  // ═══════════════════════════════════════════════════════════════════════════
  const { data: linkQueue, error: linkError } = await supabase
    .from("link_delete_queue")
    .select("id, chat_id, bot_message_id")
    .lte("delete_at", now)
    .limit(100) // Process in batches to avoid timeout

  if (linkError) {
    console.error("[v0] Error fetching link_delete_queue:", linkError.message)
  } else if (linkQueue && linkQueue.length > 0) {
    console.log(`[v0] Processing ${linkQueue.length} link messages for deletion`)

    const deletedIds: number[] = []

    for (const item of linkQueue) {
      const success = await deleteMessage(token, Number(item.chat_id), Number(item.bot_message_id))
      if (success) {
        results.link_messages_deleted++
        deletedIds.push(item.id)
      } else {
        results.link_messages_failed++
        // Still remove from queue to avoid retrying indefinitely
        deletedIds.push(item.id)
      }
    }

    // Remove processed items from queue
    if (deletedIds.length > 0) {
      const { error: delError } = await supabase
        .from("link_delete_queue")
        .delete()
        .in("id", deletedIds)

      if (delError) {
        console.error("[v0] Error removing from link_delete_queue:", delError.message)
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 2. PROCESS EXPIRED VIDEO SESSIONS
  //    Delete bot messages and then the session records
  // ═══════════════════════════════════════════════════════════════════════════
  const { data: expiredSessions, error: sessionError } = await supabase
    .from("video_sessions")
    .select("id, chat_id, bot_message_ids")
    .lte("expires_at", now)
    .limit(100) // Process in batches

  if (sessionError) {
    console.error("[v0] Error fetching expired video_sessions:", sessionError.message)
  } else if (expiredSessions && expiredSessions.length > 0) {
    console.log(`[v0] Processing ${expiredSessions.length} expired video sessions`)

    const sessionIdsToDelete: string[] = []

    for (const session of expiredSessions) {
      // Delete all bot messages associated with this session
      const messageIds = session.bot_message_ids ?? []
      const chatId = session.chat_id

      if (chatId && messageIds.length > 0) {
        for (const msgId of messageIds) {
          const success = await deleteMessage(token, Number(chatId), Number(msgId))
          if (success) {
            results.video_messages_deleted++
          } else {
            results.video_messages_failed++
          }
        }
      }

      sessionIdsToDelete.push(session.id)
    }

    // Delete the expired sessions from database
    // Note: The BEFORE DELETE trigger will archive views to video_stats
    if (sessionIdsToDelete.length > 0) {
      const { error: delError } = await supabase
        .from("video_sessions")
        .delete()
        .in("id", sessionIdsToDelete)

      if (delError) {
        console.error("[v0] Error deleting video_sessions:", delError.message)
      } else {
        results.video_sessions_deleted = sessionIdsToDelete.length
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // 3. PROCESS PENDING TELEGRAM DELETIONS (from Supabase pg_cron)
  //    These are queued by the database cron job for external API processing
  // ═══════════════════════════════════════════════════════════════════════════
  const { data: pendingDeletions, error: pendingError } = await supabase
    .from("pending_telegram_deletions")
    .select("id, chat_id, message_id, source_type, source_id")
    .eq("status", "pending")
    .limit(100)

  let pendingProcessed = 0
  let pendingFailed = 0

  if (pendingError) {
    console.error("[v0] Error fetching pending_telegram_deletions:", pendingError.message)
  } else if (pendingDeletions && pendingDeletions.length > 0) {
    console.log(`[v0] Processing ${pendingDeletions.length} pending Telegram deletions`)

    for (const item of pendingDeletions) {
      const success = await deleteMessage(token, Number(item.chat_id), Number(item.message_id))
      
      // Update status
      const { error: updateError } = await supabase
        .from("pending_telegram_deletions")
        .update({
          status: success ? "processed" : "failed",
          processed_at: new Date().toISOString(),
        })
        .eq("id", item.id)

      if (updateError) {
        console.error("[v0] Error updating pending deletion status:", updateError.message)
      }

      if (success) {
        pendingProcessed++
      } else {
        pendingFailed++
      }
    }
  }

  console.log("[v0] Cron auto-delete completed:", results, { pendingProcessed, pendingFailed })

  return NextResponse.json({
    ok: true,
    message: "Auto-delete cron completed",
    ...results,
    pending_processed: pendingProcessed,
    pending_failed: pendingFailed,
    processed_at: now,
  })
}
