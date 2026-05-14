// ── Terabox API client via xAPIverse ─────────────────────────────────────────
// Docs: https://xapiverse.com — converts Terabox share links into streamable
// and downloadable direct links.

export const TERABOX_API_URL = "https://xapiverse.com/api/terabox-pro"
export const TERABOX_API_KEY = "sk_d90a0523e5a7209c00ee8da2fec3730e"

// Domains that are valid Terabox share links (all known mirrors)
export const TERABOX_DOMAINS = [
  "terabox.com",
  "1024terabox.com",
  "freeterabox.com",
  "4funbox.com",
  "teraboxlink.com",
  "teraboxlinke.com",   // extra-e mirror
  "terabox.fun",
  "mirrobox.com",
  "nephobox.com",
  "momerybox.com",
  "tibibox.com",
  "terasharelink.com",
  "terafileshare.com",
  "terabox.app",
  "1024tera.com",
  "gibibox.com",
  "quatrevingtdixhuit.fr",
  "teraboxlinky.com",
  "teraboxshare.com",
]

// ── Types ─────────────────────────────────────────────────────────────────────
export interface TeraboxFile {
  name: string
  size: number
  size_formatted: string
  type: string
  fs_id: number
  folder: string
  is_dir: string
  quality: string
  duration: string
  thumbnail: string
  zip_dlink: string
  normal_dlink: string
  subtitle_url: string
  fast_stream_url: Record<string, string> // { "360p": "...", "480p": "..." }
}

export interface TeraboxApiResponse {
  status: "success" | "error"
  total_files: number
  folder_zip_dlink: string
  list: TeraboxFile[]
  message?: string // present on error
}

// ── Match a parsed hostname against our known domain list ─────────────────────
function isTeraboxHostname(rawHostname: string): boolean {
  const hostname = rawHostname.toLowerCase().replace(/^www\./, "")
  // 1. Exact match or subdomain match  e.g. "terabox.com" or "dl.terabox.com"
  if (TERABOX_DOMAINS.some((d) => hostname === d || hostname.endsWith(`.${d}`))) return true
  // 2. Fallback: hostname contains "terabox" keyword (catches new mirrors like
  //    "teraboxlinke.com", "teraboxapp.com", "teraboxlink.net", etc.)
  if (hostname.includes("terabox")) return true
  return false
}

// ── Detect if a text string contains any Terabox URL ─────────────────────────
export function isTeraboxUrl(text: string): boolean {
  try {
    const urlRegex = /https?:\/\/[^\s]+/gi
    const matches = text.match(urlRegex) ?? []
    return matches.some((raw) => {
      try { return isTeraboxHostname(new URL(raw).hostname) } catch { return false }
    })
  } catch {
    return false
  }
}

// ── Extract first Terabox URL from a text string ──────────────────────────────
export function extractTeraboxUrl(text: string): string | null {
  try {
    const urlRegex = /https?:\/\/[^\s]+/gi
    const matches = text.match(urlRegex) ?? []
    return (
      matches.find((raw) => {
        try { return isTeraboxHostname(new URL(raw).hostname) } catch { return false }
      }) ?? null
    )
  } catch {
    return null
  }
}

// ── Call the xAPIverse Terabox API ────────────────────────────────────────────
export async function resolveTeraboxLink(url: string): Promise<TeraboxApiResponse> {
  const res = await fetch(TERABOX_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xAPIverse-Key": TERABOX_API_KEY,
    },
    body: JSON.stringify({ url }),
  })

  if (!res.ok) {
    throw new Error(`Terabox API HTTP error: ${res.status}`)
  }

  const data: TeraboxApiResponse = await res.json()
  return data
}

// ── Format file size to human-readable ───────────────────────────────────────
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`
}

// ── Build Telegram message text for a resolved Terabox file ──────────────────
export function buildTeraboxMessage(file: TeraboxFile, originalUrl: string): string {
  const typeIcon = file.type === "video" ? "🎬" : file.type === "audio" ? "🎵" : "📄"
  const lines: string[] = []

  lines.push(`${typeIcon} <b>${escapeHtml(file.name)}</b>`)
  lines.push("")

  if (file.size_formatted) lines.push(`📦 Size: <code>${file.size_formatted}</code>`)
  if (file.type === "video") {
    if (file.duration && file.duration !== "00:00") lines.push(`⏱ Duration: <code>${file.duration}</code>`)
    if (file.quality) lines.push(`📺 Quality: <code>${file.quality}</code>`)
  }
  lines.push(`📂 Type: <code>${file.type}</code>`)

  return lines.join("\n")
}

// Escape HTML special chars for Telegram HTML parse mode
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}
