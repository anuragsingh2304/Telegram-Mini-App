import { resolveTeraboxLink, isTeraboxUrl } from "@/lib/terabox"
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

    const data = await resolveTeraboxLink(url)

    if (data.status !== "success" || !data.list?.length) {
      return Response.json(
        { ok: false, error: data.message ?? "Failed to resolve Terabox link" },
        { status: 422 },
      )
    }

    return Response.json({ ok: true, ...data })
  } catch (err) {
    console.error("[v0] /api/terabox error:", err)
    return Response.json({ ok: false, error: "Internal server error" }, { status: 500 })
  }
}
