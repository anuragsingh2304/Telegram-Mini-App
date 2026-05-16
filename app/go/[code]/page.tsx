"use client"

import { useEffect, useState, useRef } from "react"
import { motion } from "framer-motion"
import { useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { useAds } from "@/hooks/use-ads"
import { AdGate } from "@/components/ad-gate"
import { ExternalLink, Loader2, AlertCircle, Send } from "lucide-react"

interface LinkData {
  id: string
  short_code: string
  destination_url: string
  title: string
  description: string | null
  button_text: string
  is_active: boolean
}

function clean(code: string): string {
  return code.startsWith("go_") ? code.slice(3) : code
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

export default function RedirectPage() {
  const params = useParams()
  const rawCode = params.code as string | undefined

  const [linkData, setLinkData] = useState<LinkData | null>(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)
  const [redirecting, setRedirecting] = useState(false)

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()
  const supabase = createClient()

  useEffect(() => {
    const code = rawCode ? clean(rawCode) : null
    if (!code) {
      setError("Invalid or missing link code")
      setLoading(false)
      return
    }

    supabase
      .from("shortened_links")
      .select("id, short_code, destination_url, title, description, button_text, is_active")
      .eq("short_code", code)
      .single()
      .then(({ data, error: err }) => {
        if (err || !data) {
          setError("This link does not exist or has expired")
        } else if (!data.is_active) {
          setError("This link has been deactivated")
        } else {
          supabase.rpc("increment_link_clicks", { link_id: data.id })
          setLinkData(data)
        }
        setLoading(false)
      })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawCode])

  // Use a ref to a hidden anchor — most reliable way to open URLs
  const linkRef = useRef<HTMLAnchorElement>(null)

  const handleContinue = async () => {
    if (!linkData || redirecting) return
    setRedirecting(true)

    const url          = linkData.destination_url
    const apiUrl       = `/api/links/${linkData.short_code}`
    const body         = JSON.stringify({ type: "destination" })
    const isTelegramUrl = /^https?:\/\/(t\.me|telegram\.me|telegram\.dog)\//i.test(url)

    // ── Record destination click BEFORE redirect ──────────────────────────────
    // keepalive:true tells the browser to complete this request even if the
    // page navigates away immediately after. This is the correct pattern for
    // "click tracking + redirect" flows inside Telegram WebApp.
    // sendBeacon is used as a fallback when keepalive fetch is not supported.
    try {
      const sent = navigator.sendBeacon
        ? navigator.sendBeacon(apiUrl, new Blob([body], { type: "application/json" }))
        : false

      if (!sent) {
        // sendBeacon unavailable or returned false — use keepalive fetch instead
        await fetch(apiUrl, {
          method:    "POST",
          headers:   { "Content-Type": "application/json" },
          body,
          keepalive: true,
        })
      }
    } catch {
      // Never block the redirect on tracking failure
    }

    // ── Redirect to destination ───────────────────────────────────────────────
    if (isTelegramUrl) {
      linkRef.current?.click()
    } else {
      const tg = window.Telegram?.WebApp
      if (tg?.openLink) {
        tg.openLink(url, { try_instant_view: false })
      } else {
        linkRef.current?.click()
      }
    }

    setTimeout(() => setRedirecting(false), 2500)
  }

  if (loading || !adsChecked) return <RedirectSkeleton />
  if (error || !linkData)     return <RedirectError message={error ?? "Link unavailable"} />

  if (showGate && !adReady) {
    return <AdGate sdkReady={sdkReady} pageType="watch" onAdDone={fireAd} />
  }

  const isTelegramUrl = /^https?:\/\/(t\.me|telegram\.me|telegram\.dog)\//i.test(linkData.destination_url)

  return (
    <div className="min-h-screen bg-[#0d0d1a] flex flex-col">
      {/* Hidden anchor — Telegram automatically intercepts t.me links when clicked */}
      <a
        ref={linkRef}
        href={linkData.destination_url}
        target="_blank"
        rel="noopener noreferrer"
        className="hidden"
        aria-hidden="true"
      />

      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div
          className="w-full max-w-sm space-y-6 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <motion.div
            className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isTelegramUrl ? "bg-[#2AABEE]/15" : "bg-violet-500/15"}`}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
          >
            {isTelegramUrl ? (
              <Send className="w-7 h-7 text-[#2AABEE]" />
            ) : (
              <ExternalLink className="w-7 h-7 text-violet-400" />
            )}
          </motion.div>

          <motion.h1
            className="text-lg font-bold text-white text-balance"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            {linkData.title}
          </motion.h1>

          {linkData.description && (
            <motion.p
              className="text-sm text-white/50 leading-relaxed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
            >
              {linkData.description}
            </motion.p>
          )}
        </motion.div>
      </div>

      {/* Bottom action */}
      <motion.div
        className="px-4 pb-8 pt-4"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <button
          onClick={handleContinue}
          disabled={redirecting}
          className={`w-full py-4 px-6 rounded-xl font-semibold text-base flex items-center justify-center gap-2.5 transition-all active:scale-[0.98] disabled:opacity-70 shadow-lg ${
            isTelegramUrl
              ? "bg-[#2AABEE] text-white shadow-[#2AABEE]/30"
              : "bg-violet-600 text-white shadow-violet-900/40"
          }`}
        >
          {redirecting ? (
            <><Loader2 className="w-5 h-5 animate-spin" />Opening...</>
          ) : (
            <>
              {isTelegramUrl ? <Send className="w-5 h-5" /> : <ExternalLink className="w-5 h-5" />}
              {linkData.button_text}
            </>
          )}
        </button>

        <p className="text-center text-[11px] text-white/30 mt-3">
          {isTelegramUrl ? "Opens inside Telegram" : "Opens in your browser"}
        </p>
      </motion.div>
    </div>
  )
}
