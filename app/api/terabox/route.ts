import { resolveTeraboxLink, isTeraboxUrl } from "@/lib/terabox"
import { createServiceClient } from "@/lib/supabase/server"
import { NextRequest } from "next/server"

// POST /api/terabox
// Body: { url: string }
// Resolves a Terabox share link into streamable and downloadable direct links.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const url: string = body?.url?.trim()

    if (!url) {
      return Response.json({ ok: false, error: "url is required" }, { status: 400 })
    }

    if (!isTeraboxUrl(url)) {
      return Response.json({ ok: false, error: "Not a valid Terabox URL" }, { status: 400 })
    }

    // Fetch API key from DB (admin settings)
    const supabase = createServiceClient()
    const { data: settings } = await supabase
      .from("app_settings")
      .select("terabox_api_key")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()

    const apiKey = settings?.terabox_api_key ?? null

    const data = await resolveTeraboxLink(url, apiKey)

    if (data.status !== "success" || !data.list?.length) {
      return Response.json(
        { ok: false, error: data.message ?? "Failed to resolve Terabox link" },
        { status: 422 },
      )
    }

    return Response.json({ ok: true, ...data })
  } catch (err) {
    console.error("[terabox] /api/terabox error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}
