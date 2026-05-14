"use client"

import { motion } from "framer-motion"
import { ArrowLeft, Search, Moon, Sun } from "lucide-react"
import { useTheme } from "next-themes"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

interface MiniAppHeaderProps {
  showBack?: boolean
  title?: string
  className?: string
}

export function MiniAppHeader({ showBack = false, title, className }: MiniAppHeaderProps) {
  const { theme, setTheme } = useTheme()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  return (
    <header
      className={cn(
        "h-12 flex items-center justify-between px-2 bg-card/90 backdrop-blur-md border-b border-border/50 sticky top-0 z-40",
        className
      )}
    >
      {/* Left */}
      <div className="flex items-center gap-2">
        {showBack ? (
          <motion.button
            className="p-1.5 hover:bg-accent rounded-sm transition-colors"
            onClick={() => router.back()}
            whileTap={{ scale: 0.95 }}
          >
            <ArrowLeft className="w-4 h-4 text-foreground" />
          </motion.button>
        ) : (
          <div className="flex items-center gap-1.5">
            <div className="w-7 h-7 rounded-sm bg-primary flex items-center justify-center violet-glow-sm">
              <span className="text-xs font-bold text-primary-foreground">TS</span>
            </div>
            <span className="text-sm font-semibold text-foreground">TeleStream</span>
          </div>
        )}
      </div>

      {/* Center Title */}
      {title && (
        <h1 className="text-sm font-medium text-foreground absolute left-1/2 -translate-x-1/2 max-w-[40%] truncate">
          {title}
        </h1>
      )}

      {/* Right */}
      <div className="flex items-center gap-1">
        <motion.button
          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
          whileTap={{ scale: 0.95 }}
        >
          <Search className="w-4 h-4 text-foreground" />
        </motion.button>

        <motion.button
          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          whileTap={{ scale: 0.95 }}
          aria-label="Toggle theme"
        >
          {/* Render placeholder until mounted — prevents SSR/client mismatch */}
          {!mounted ? (
            <div className="w-4 h-4" />
          ) : theme === "dark" ? (
            <Sun className="w-4 h-4 text-foreground" />
          ) : (
            <Moon className="w-4 h-4 text-foreground" />
          )}
        </motion.button>
      </div>
    </header>
  )
}
