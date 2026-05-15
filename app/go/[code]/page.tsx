"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { useParams, useSearchParams } from "next/navigation"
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

// Resolve the short code from multiple sources (path param, query param, Telegram WebApp)
function resolveShortCode(pathCode: string | undefined): string | null {
  // Source 1: Path parameter /go/[code]
  if (pathCode) return pathCode
  
  // Source 2: Telegram WebApp SDK (for mini app URL with startapp)
  if (typeof window !== "undefined") {
    const tg = (window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { start_param?: string } } } }).Telegram?.WebApp
    if (tg?.initDataUnsafe?.start_param) return tg.initDataUnsafe.start_param
    
    // Source 3: URL search params ?startapp= or ?code=
    const p = new URLSearchParams(window.location.search)
    const fromSearch = p.get("startapp") ?? p.get("code")
    if (fromSearch) return fromSearch
    
    // Source 4: URL hash #startapp= or #tgWebAppStartParam=
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""))
    return hash.get("startapp") ?? hash.get("code") ?? hash.get("tgWebAppStartParam") ?? null
  }
  
  return null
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
  const searchParams = useSearchParams()
  const pathCode = params.code as string | undefined
  
  const [code, setCode] = useState<string | null>(null)

  const [linkData, setLinkData] = useState<LinkData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [redirecting, setRedirecting] = useState(false)

  const { adsChecked, showGate, sdkReady, adReady, fireAd } = useAds()
  const supabase = createClient()

  // Resolve code on mount
  useEffect(() => {
    const resolved = resolveShortCode(pathCode)
    setCode(resolved)
  }, [pathCode, searchParams])

  // Fetch link data
  useEffect(() => {
    async function fetchLink() {
      if (!code) {
        // Still resolving or no code found
        if (code === null) return // Wait for resolution
        setError("Invalid link")
        setLoading(false)
        return
      }

      const { data, error: fetchError } = await supabase
        .from("shortened_links")
        .select("id, short_code, destination_url, title, description, button_text, is_active")
        .eq("short_code", code)
        .single()

      if (fetchError || !data) {
        setError("This link does not exist or has expired")
        setLoading(false)
        return
      }

      if (!data.is_active) {
        setError("This link has been deactivated")
        setLoading(false)
        return
      }

      // Increment click count
      await supabase.rpc("increment_link_clicks", { link_id: data.id })

      setLinkData(data)
      setLoading(false)
    }

    fetchLink()
  }, [code, supabase])

  const handleContinue = () => {
    if (!linkData) return
    setRedirecting(true)

    const url = linkData.destination_url

    // Telegram WebApp — must use SDK methods to open external URLs
    const tg = (window as unknown as {
      Telegram?: { WebApp?: { openLink?: (url: string) => void; openTelegramLink?: (url: string) => void } }
    }).Telegram?.WebApp

    if (tg?.openLink) {
      // openLink opens any URL in the default browser from within Telegram
      tg.openLink(url)
      // Reset redirecting after brief delay (WebApp stays open)
      setTimeout(() => setRedirecting(false), 1500)
    } else {
      // Normal browser — direct navigation
      window.location.href = url
    }
  }

  // Show skeleton while loading
  if (loading || !adsChecked) return <RedirectSkeleton />

  // Show error
  if (error || !linkData) return <RedirectError message={error ?? "Link unavailable"} />

  // Show ad gate first
  if (showGate && !adReady) {
    return <AdGate sdkReady={sdkReady} pageType="watch" onAdDone={fireAd} />
  }

  // Show landing page after ads
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div
        className="w-full max-w-sm space-y-6 text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Icon */}
        <motion.div
          className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        >
          <ExternalLink className="w-8 h-8 text-primary" />
        </motion.div>

        {/* Title */}
        <motion.h1
          className="text-xl font-bold text-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          {linkData.title}
        </motion.h1>

        {/* Description */}
        {linkData.description && (
          <motion.p
            className="text-sm text-muted-foreground"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            {linkData.description}
          </motion.p>
        )}

        {/* Animated Button */}
        <motion.button
          onClick={handleContinue}
          disabled={redirecting}
          className="relative w-full py-4 px-6 bg-primary text-primary-foreground rounded-lg font-semibold text-base overflow-hidden disabled:opacity-70"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {/* Pulse animation */}
          <motion.span
            className="absolute inset-0 bg-white/20 rounded-lg"
            animate={{
              scale: [1, 1.05, 1],
              opacity: [0.5, 0, 0.5]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
          
          {/* Ring pulse */}
          <motion.span
            className="absolute inset-0 border-2 border-primary rounded-lg"
            animate={{
              scale: [1, 1.1, 1.2],
              opacity: [0.8, 0.4, 0]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeOut"
            }}
          />

          <span className="relative flex items-center justify-center gap-2">
            {redirecting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Redirecting...
              </>
            ) : (
              <>
                <ExternalLink className="w-5 h-5" />
                {linkData.button_text}
              </>
            )}
          </span>
        </motion.button>

        {/* Subtle hint */}
        <motion.p
          className="text-[10px] text-muted-foreground"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
        >
          You will be redirected to the destination
        </motion.p>
      </motion.div>
    </div>
  )
}
