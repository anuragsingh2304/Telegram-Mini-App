"use client"

import { motion } from "framer-motion"
import { Bell, Moon, Sun, User, ChevronDown, Menu } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { useState } from "react"

interface AdminHeaderProps {
  title: string
  onMenuToggle?: () => void
  className?: string
}

export function AdminHeader({ title, onMenuToggle, className }: AdminHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [showProfile, setShowProfile] = useState(false)
  const [notifications] = useState(3)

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

        {/* Notifications */}
        <motion.button
          className="p-1.5 hover:bg-accent rounded-sm transition-colors relative"
          whileTap={{ scale: 0.95 }}
        >
          <Bell className="w-4 h-4 text-foreground" />
          {notifications > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-primary text-[9px] font-medium text-primary-foreground rounded-full flex items-center justify-center">
              {notifications}
            </span>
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

          {showProfile && (
            <motion.div
              className="absolute right-0 top-full mt-1 w-40 bg-card border border-border/50 rounded-sm shadow-lg violet-glow-sm overflow-hidden"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="p-2 border-b border-border/50">
                <p className="text-xs font-medium text-foreground">Admin User</p>
                <p className="text-[10px] text-muted-foreground">admin@telestream.app</p>
              </div>
              <div className="p-1">
                <button className="w-full text-left px-2 py-1.5 text-xs text-foreground hover:bg-accent rounded-sm transition-colors">
                  Profile Settings
                </button>
                <button className="w-full text-left px-2 py-1.5 text-xs text-foreground hover:bg-accent rounded-sm transition-colors">
                  Help & Support
                </button>
                <button className="w-full text-left px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10 rounded-sm transition-colors">
                  Sign Out
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </header>
  )
}
