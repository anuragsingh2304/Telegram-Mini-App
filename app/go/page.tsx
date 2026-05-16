"use client"

import { useEffect, useState, Suspense } from "react"
import { motion } from "framer-motion"
import { useSearchParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { useAds } from "@/hooks/use-ads"
import { AdGate } from "@/components/ad-gate"
import { ExternalLink, Loader2, AlertCircle } from "lucide-react"

interface LinkData {
  id: string
  short_code: string
  destination_url: string
  title: string
  description: string | null
  button_text: string
  is_active: boolean
}

// Strip go_ prefix — added to mini app startapp param so /watch can detect and redirect
function clean(code: string): string {
  return code.startsWith("go_") ? code.slice(3) : code
}

// Resolve short code from Telegram WebApp SDK or URL params
// Called after 300ms delay to allow Telegram SDK to inject start_param
function resolveCode(): string | null {
  if (typeof window === "undefined") return null

  // 1. Telegram WebApp SDK — most reliable inside Telegram
  const tg = (window as unknown as {
    Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } }
  }).Telegram?.WebApp
  if (tg?.initDataUnsafe?.start_param) return clean(tg.initDataUnsafe.start_param)

  // 2. URL search params ?startapp= or ?code=
  const p = new URLSearchParams(window.location.search)
  const fromSearch = p.get("startapp") ?? p.get("code")
  if (fromSearch) return clean(fromSearch)

  // 3. URL hash #startapp= or #tgWebAppStartParam=
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
  const fromHash = hash.get("startapp") ?? hash.get("code") ?? hash.get("tgWebAppStartParam") ?? null
  return fromHash ? clean(fromHash) : null
}

function RedirectSkeleton() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="h-6 w-32 bg-muted/50 rounded animate-pulse mx-auto" />
        <div className="h-4 w-48 bg-muted/30 rounded animate-pulse mx-auto" />
        <div className="h-12 w-full bg-muted/50 rounded animate-pulse mt-6" />
      </div>
    </div>
  )
}

function RedirectError({ message }: { message: string }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center space-y-3">
        <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6 text-destructive" />
        </div>
        <p className="text-sm text-foreground font-medium">Link Not Found</p>
        <p className="text-xs text-muted-foreground">{message}</p>
      </div>
    </div>
  )
}

function GoPageContent() {
  const searchParams = useSearchParams()

  const [linkData, setLinkData] = useState<LinkData | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)
  const [redirecting, setRedirecting] = useState(false)

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()
  const supabase = createClient()

  useEffect(() => {
    // 300ms delay to let Telegram SDK inject start_param before reading it
    const t = setTimeout(async () => {
      const code = resolveCode()
      if (!code) {
        setError("No link code found")
        setLoading(false)
        return
      }

      const { data, error: err } = await supabase
        .from("shortened_links")
        .select("id, short_code, destination_url, title, description, button_text, is_active")
        .eq("short_code", code)
        .single()

      if (err || !data) {
        setError("This link does not exist or has expired")
      } else if (!data.is_active) {
        setError("This link has been deactivated")
      } else {
        supabase.rpc("increment_miniapp_clicks", { link_id: data.id })
        setLinkData(data)
      }
      setLoading(false)
    }, 300)

    return () => clearTimeout(t)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  const handleContinue = () => {
    if (!linkData) return
    setRedirecting(true)
    const url = linkData.destination_url

    const tg = (window as unknown as {
      Telegram?: {
        WebApp?: {
          openLink?: (url: string, opts?: { try_instant_view?: boolean }) => void
          openTelegramLink?: (url: string) => void
        }
      }
    }).Telegram?.WebApp

    // Telegram links (t.me, telegram.me) MUST use openTelegramLink — opens inside Telegram app
    // Any other URL uses openLink — opens in external browser
    const isTelegramUrl = /^https?:\/\/(t\.me|telegram\.me|telegram\.dog)\//i.test(url)

    if (tg && isTelegramUrl && tg.openTelegramLink) {
      tg.openTelegramLink(url)
      setTimeout(() => setRedirecting(false), 1500)
    } else if (tg?.openLink) {
      tg.openLink(url, { try_instant_view: false })
      setTimeout(() => setRedirecting(false), 1500)
    } else {
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => setRedirecting(false), 1000)
    }
  }
  }

  if (loading || !adsChecked) return <RedirectSkeleton />
  if (error || !linkData)     return <RedirectError message={error ?? "Link unavailable"} />

  if (showGate && !adReady) {
    return <AdGate sdkReady={sdkReady} pageType="watch" onAdDone={fireAd} />
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        className="w-full max-w-sm space-y-6 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <motion.div
          className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
        >
          <ExternalLink className="w-8 h-8 text-primary" />
        </motion.div>

        <motion.h1
          className="text-xl font-bold text-foreground text-balance"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.25 }}
        >
          {linkData.title}
        </motion.h1>

        {linkData.description && (
          <motion.p
            className="text-sm text-muted-foreground leading-relaxed"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
          >
            {linkData.description}
          </motion.p>
        )}

        <motion.div
          className="relative"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <span className="absolute inset-0 rounded-xl bg-primary/30 animate-ping pointer-events-none" />
          <button
            onClick={handleContinue}
            disabled={redirecting}
            className="relative w-full py-4 px-6 bg-primary text-primary-foreground rounded-xl font-semibold text-base flex items-center justify-center gap-2 disabled:opacity-70 active:scale-95 transition-transform"
          >
            {redirecting ? (
              <><Loader2 className="w-5 h-5 animate-spin" />Opening...</>
            ) : (
              <><ExternalLink className="w-5 h-5" />{linkData.button_text}</>
            )}
          </button>
        </motion.div>

        <motion.p
          className="text-[10px] text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          {/^https?:\/\/(t\.me|telegram\.me|telegram\.dog)\//i.test(linkData.destination_url)
            ? "Opens inside Telegram"
            : "Opens in your browser"}
        </motion.p>
      </motion.div>
    </div>
  )
}

export default function GoPage() {
  return (
    <Suspense fallback={<RedirectSkeleton />}>
      <GoPageContent />
    </Suspense>
  )
}
