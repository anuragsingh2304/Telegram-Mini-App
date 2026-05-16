"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Moon, Sun, User, ChevronDown, Menu, LogOut, Settings } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface AdminHeaderProps {
  title: string
  onMenuToggle?: () => void
  className?: string
}

export function AdminHeader({ title, onMenuToggle, className }: AdminHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [showProfile, setShowProfile] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? null)
    })
  }, [])

  const handleSignOut = async () => {
    setShowProfile(false)
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  const handleSettings = () => {
    setShowProfile(false)
    router.push("/admin/settings")
  }

  return (
    <header
      className={cn(
        "h-12 flex items-center justify-between px-2 bg-card/80 backdrop-blur-sm border-b border-border/50 sticky top-0 z-40",
        className
      )}
    >
      {/* Left */}
      <div className="flex items-center gap-2">
        <button
          onClick={onMenuToggle}
          className="p-1.5 hover:bg-accent rounded-sm transition-colors lg:hidden"
        >
          <Menu className="w-4 h-4 text-foreground" />
        </button>
        <div className="flex items-center gap-1.5">
          <div className="w-6 h-6 rounded-sm bg-primary flex items-center justify-center">
            <span className="text-[10px] font-bold text-primary-foreground">TS</span>
          </div>
          <span className="text-sm font-semibold text-foreground hidden sm:inline">TeleStream</span>
        </div>
      </div>

      {/* Center */}
      <h1 className="text-sm font-medium text-foreground absolute left-1/2 -translate-x-1/2">
        {title}
      </h1>

      {/* Right */}
      <div className="flex items-center gap-1">
        {/* Theme Toggle */}
        <motion.button
          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          whileTap={{ scale: 0.95 }}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-foreground" />
          ) : (
            <Moon className="w-4 h-4 text-foreground" />
          )}
        </motion.button>

        {/* Profile Dropdown */}
        <div className="relative">
          <motion.button
            className="flex items-center gap-1 p-1 hover:bg-accent rounded-sm transition-colors"
            onClick={() => setShowProfile(!showProfile)}
            whileTap={{ scale: 0.95 }}
          >
            <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
            <ChevronDown className="w-3 h-3 text-muted-foreground hidden sm:block" />
          </motion.button>

          <AnimatePresence>
            {showProfile && (
              <>
                {/* Backdrop */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowProfile(false)}
                />

                <motion.div
                  className="absolute right-0 top-full mt-1 w-48 bg-card border border-border/50 rounded-sm shadow-lg overflow-hidden z-50"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                >
                  {/* User info */}
                  <div className="px-3 py-2.5 border-b border-border/50">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
                        <User className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-foreground truncate">Admin</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {email ?? "Loading..."}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="p-1">
                    <button
                      onClick={handleSettings}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-foreground hover:bg-accent rounded-sm transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-muted-foreground" />
                      Settings
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10 rounded-sm transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  )
}
