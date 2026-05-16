// ── Terabox API client via xAPIverse ─────────────────────────────────────────
// All Terabox mirror domains share one universal path pattern: /s/<token>
// Detection is path-first — no domain list required.

const TERABOX_API_URL = "https://xapiverse.com/api/terabox-pro"

// Fallback key (used only if none is stored in DB)
const TERABOX_API_KEY_FALLBACK = "sk_d90a0523e5a7209c00ee8da2fec3730e"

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
  message?: string
}

// ── Universal detection: ANY URL with /s/<token> path is a Terabox share link ─
// This covers all 50+ mirror domains without needing a domain list.
// Pattern: https://<any-host>/s/<alphanumeric-token>
const TERABOX_URL_RE = /https?:\/\/[^\s/]+\/s\/[A-Za-z0-9_-]{6,}/gi

function isSingleTeraboxUrl(raw: string): boolean {
  try {
    const { pathname, hostname } = new URL(raw)
    // Primary: /s/ share path (universal across all mirrors)
    if (/^\/s\/[A-Za-z0-9_-]{6,}/.test(pathname)) return true
    // Secondary: hostname contains "terabox" (catches any domain we missed)
    if (hostname.toLowerCase().includes("terabox")) return true
    return false
  } catch {
    return false
  }
}

// ── Detect if text contains any Terabox share URL ────────────────────────────
export function isTeraboxUrl(text: string): boolean {
  const matches = text.match(/https?:\/\/[^\s]+/gi) ?? []
  return matches.some(isSingleTeraboxUrl)
}

// ── Extract the first Terabox URL from text ───────────────────────────────────
export function extractTeraboxUrl(text: string): string | null {
  const matches = text.match(/https?:\/\/[^\s]+/gi) ?? []
  return matches.find(isSingleTeraboxUrl) ?? null
}

// ── Extract ALL unique Terabox URLs from text ─────────────────────────────────
// Handles messages with 50+ links — deduplicates by URL string.
export function extractAllTeraboxUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s]+/gi) ?? []
  const filtered = matches.filter(isSingleTeraboxUrl)
  return [...new Set(filtered)]
}

// ── Call the xAPIverse Terabox Pro API ────────────────────────────────────────
// apiKey: pass the key stored in DB (app_settings.terabox_api_key).
//         Falls back to the hardcoded dev key if none provided.
export async function resolveTeraboxLink(url: string, apiKey?: string | null): Promise<TeraboxApiResponse> {
  const key = apiKey?.trim() || TERABOX_API_KEY_FALLBACK
  const res = await fetch(TERABOX_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xAPIverse-Key": key,
    },
    body: JSON.stringify({ url }),
  })

  if (!res.ok) {
    throw new Error(`Terabox API HTTP ${res.status}: ${res.statusText}`)
  }

  const data: TeraboxApiResponse = await res.json()
  return data
}

// ── Pick best available stream URL ────────────────────────────────────────────
// Prefer highest quality: 720p > 480p > 360p > first available
export function getBestStreamUrl(streams: Record<string, string>): string | null {
  if (!streams || Object.keys(streams).length === 0) return null
  const priority = ["1080p", "720p", "480p", "360p"]
  for (const q of priority) {
    if (streams[q]) return streams[q]
  }
  // Fallback: first entry by insertion order
  const first = Object.values(streams)[0]
  return first ?? null
}

// ── Escape HTML for Telegram HTML parse mode ──────────────────────────────────
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
}

// ── Generate a short random session ID ───────────────────────────────────────
// 8 chars from base62 alphabet → ~218 trillion combinations
export function generateSessionId(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
  let id = ""
  for (let i = 0; i < 8; i++) {
    id += chars[Math.floor(Math.random() * chars.length)]
  }
  return id
}

// ── Build Telegram caption for a resolved Terabox file ───────────────────────
export function buildTeraboxMessage(file: TeraboxFile): string {
  const lines: string[] = []

  lines.push(`<b>${escapeHtml(file.name)}</b>`)

  if (file.size_formatted) lines.push(`Size: <code>${file.size_formatted}</code>`)

  if (file.type === "video") {
    if (file.duration && file.duration !== "00:00" && file.duration !== "0:00") {
      lines.push(`Duration: <code>${file.duration}</code>`)
    }
    if (file.quality) lines.push(`Quality: <code>${file.quality}</code>`)
  }

  lines.push("")
  lines.push(`⚠️ <i>This video will be automatically deleted in <b>30 minutes</b>.</i>`)
  lines.push(`<i>Please save or download it before it expires.</i>`)

  return lines.join("\n")
}
