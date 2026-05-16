/**
 * Smart URL opener for Telegram Mini Apps.
 *
 * Per Telegram docs:
 *  - openTelegramLink(url) — for t.me / telegram.me links — opens inside Telegram app
 *  - openLink(url, opts)   — for all other external URLs — opens in device browser
 *
 * Calling openLink() on a t.me URL causes Telegram to silently block it.
 * Calling openTelegramLink() on a non-t.me URL also fails.
 * This helper auto-detects the right method.
 */

type TgWebApp = {
  openLink?: (url: string, opts?: { try_instant_view?: boolean }) => void
  openTelegramLink?: (url: string) => void
}

function getTg(): TgWebApp | null {
  if (typeof window === "undefined") return null
  return (window as unknown as { Telegram?: { WebApp?: TgWebApp } })
    .Telegram?.WebApp ?? null
}

function isTelegramUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase()
    return (
      host === "t.me" ||
      host.endsWith(".t.me") ||
      host === "telegram.me" ||
      host === "telegram.dog"
    )
  } catch {
    return false
  }
}

/**
 * Opens a URL correctly from within a Telegram Mini App.
 * Works both inside Telegram and in a regular browser.
 */
export function openUrl(url: string): void {
  const tg = getTg()

  if (tg) {
    if (isTelegramUrl(url)) {
      // Must use openTelegramLink for t.me URLs — openLink is blocked by Telegram
      tg.openTelegramLink?.(url)
    } else {
      // External URL — open in device browser
      // try_instant_view: false forces browser open, not Instant View
      tg.openLink?.(url, { try_instant_view: false })
    }
  } else {
    // Normal browser fallback
    window.open(url, "_blank", "noopener,noreferrer")
  }
}
