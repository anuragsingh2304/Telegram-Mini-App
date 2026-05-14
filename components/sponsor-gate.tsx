"use client"

import { useState, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Shield, Users, MessageSquare, Globe, Lock, CheckCircle, ExternalLink, Loader2, RefreshCw, AlertCircle } from "lucide-react"
import { GlowButton } from "@/components/glow-button"

interface PendingSponsor {
  id: string
  name: string
  url: string
  type: "channel" | "group"
  visibility: "public" | "private"
  join_message: string | null
}

interface SponsorGateProps {
  /** Telegram user ID of the current viewer */
  telegramId: number | null
  /** Called once all sponsors are joined */
  onPassed: () => void
}

type VerifyState = "idle" | "loading" | "failed"

export function SponsorGate({ telegramId, onPassed }: SponsorGateProps) {
  const [pending, setPending] = useState<PendingSponsor[]>([])
  const [checked, setChecked] = useState(false)
  const [verifyState, setVerifyState] = useState<VerifyState>("idle")
  const [joined, setJoined] = useState<Set<string>>(new Set())

  const checkMembership = useCallback(async () => {
    if (!telegramId) {
      // No telegram ID available — skip the gate
      onPassed()
      return
    }
    setVerifyState("loading")
    try {
      const res = await fetch("/api/telegram/check-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegram_id: telegramId }),
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        // API error — let user through (don't block on server error)
        onPassed()
        return
      }
      if (json.passed || json.pending.length === 0) {
        onPassed()
        return
      }
      setPending(json.pending)
      setChecked(true)
      setVerifyState("idle")
    } catch {
      // Network error — don't block user
      onPassed()
    }
  }, [telegramId, onPassed])

  // Auto-check on first render
  if (!checked && verifyState === "idle") {
    checkMembership()
  }

  const handleVerify = async () => {
    setVerifyState("loading")
    try {
      const res = await fetch("/api/telegram/check-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegram_id: telegramId }),
      })
      const json = await res.json()
      if (json.passed || json.pending.length === 0) {
        onPassed()
        return
      }
      const stillPending: PendingSponsor[] = json.pending
      setPending(stillPending)
      setVerifyState(stillPending.length > 0 ? "failed" : "idle")
    } catch {
      setVerifyState("failed")
    }
  }

  // Not yet checked — show spinner
  if (!checked) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <AnimatePresence>
      {pending.length > 0 && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-background/90 backdrop-blur-sm p-3"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="w-full max-w-sm rounded-sm bg-card border border-border/50 overflow-hidden"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
          >
            {/* Header */}
            <div className="p-3 border-b border-border/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Join Required Channels</p>
                <p className="text-[10px] text-muted-foreground">
                  Join {pending.length} channel{pending.length !== 1 ? "s" : ""} to continue watching
                </p>
              </div>
            </div>

            {/* Channel list */}
            <div className="p-3 space-y-2">
              {pending.map((sponsor) => {
                const isJoined = joined.has(sponsor.id)
                const Icon = sponsor.type === "channel" ? Users : MessageSquare
                const VisIcon = sponsor.visibility === "private" ? Lock : Globe
                return (
                  <motion.div
                    key={sponsor.id}
                    layout
                    className={`flex items-center gap-2.5 p-2 rounded-sm border transition-all ${
                      isJoined
                        ? "border-green-500/30 bg-green-500/5"
                        : "border-border/50 bg-background"
                    }`}
                  >
                    {/* Icon */}
                    <div className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 ${
                      isJoined ? "bg-green-500/20" : "bg-muted"
                    }`}>
                      {isJoined
                        ? <CheckCircle className="w-4 h-4 text-green-500" />
                        : <Icon className="w-4 h-4 text-muted-foreground" />}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-xs font-medium text-foreground truncate">{sponsor.name}</p>
                        <VisIcon className="w-3 h-3 text-muted-foreground shrink-0" />
                      </div>
                      {sponsor.join_message && (
                        <p className="text-[10px] text-muted-foreground truncate">{sponsor.join_message}</p>
                      )}
                    </div>

                    {/* Join button */}
                    {!isJoined && (
                      <a
                        href={sponsor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setJoined(prev => new Set([...prev, sponsor.id]))}
                        className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 text-[10px] font-semibold bg-primary text-primary-foreground rounded-sm hover:opacity-90 transition-opacity"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Join
                      </a>
                    )}
                    {isJoined && (
                      <span className="shrink-0 text-[10px] font-medium text-green-500">Joined</span>
                    )}
                  </motion.div>
                )
              })}
            </div>

            {/* Failed hint */}
            <AnimatePresence>
              {verifyState === "failed" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden px-3"
                >
                  <div className="flex items-center gap-1.5 p-2 mb-2 bg-destructive/10 border border-destructive/20 rounded-sm">
                    <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0" />
                    <p className="text-[10px] text-destructive">
                      You still need to join all required channels. Please join and then verify again.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Verify button */}
            <div className="p-3 pt-0">
              <GlowButton
                className="w-full"
                onClick={handleVerify}
                disabled={verifyState === "loading"}
              >
                {verifyState === "loading"
                  ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking...</>
                  : <><RefreshCw className="w-4 h-4" /> I&apos;ve Joined — Verify</>
                }
              </GlowButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
