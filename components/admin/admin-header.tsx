"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Bell, Moon, Sun, User, ChevronDown, Menu, X, Check, Trash2, Video, DollarSign, Users } from "lucide-react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"
import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

interface Notification {
  id: string
  type: "video" | "revenue" | "user"
  title: string
  message: string
  time: string
  read: boolean
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "video",
    title: "New Video Uploaded",
    message: "Tech Tips #45 has been uploaded successfully",
    time: "2 min ago",
    read: false,
  },
  {
    id: "2",
    type: "revenue",
    title: "Revenue Milestone",
    message: "You've earned $500 this week from ads",
    time: "1 hour ago",
    read: false,
  },
  {
    id: "3",
    type: "user",
    title: "New Subscriber",
    message: "TechChannel gained 1,000 new subscribers",
    time: "3 hours ago",
    read: false,
  },
  {
    id: "4",
    type: "video",
    title: "Video Processing Complete",
    message: "Gaming Stream #12 is now live",
    time: "5 hours ago",
    read: true,
  },
  {
    id: "5",
    type: "revenue",
    title: "Payment Received",
    message: "Monthly payout of $1,250 processed",
    time: "1 day ago",
    read: true,
  },
]

interface AdminHeaderProps {
  title: string
  onMenuToggle?: () => void
  className?: string
}

export function AdminHeader({ title, onMenuToggle, className }: AdminHeaderProps) {
  const { theme, setTheme } = useTheme()
  const [showProfile, setShowProfile] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [notifications, setNotifications] = useState(mockNotifications)
  const router = useRouter()

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    )
  }

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id))
  }

  const clearAll = () => {
    setNotifications([])
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "video":
        return <Video className="w-4 h-4 text-primary" />
      case "revenue":
        return <DollarSign className="w-4 h-4 text-green-500" />
      case "user":
        return <Users className="w-4 h-4 text-blue-500" />
      default:
        return <Bell className="w-4 h-4 text-muted-foreground" />
    }
  }

  return (
    <>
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
            onClick={() => {
              setShowNotifications(!showNotifications)
              setShowProfile(false)
            }}
            whileTap={{ scale: 0.95 }}
          >
            <Bell className="w-4 h-4 text-foreground" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-primary text-[9px] font-medium text-primary-foreground rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </motion.button>

          {/* Profile Dropdown */}
          <div className="relative">
            <motion.button
              className="flex items-center gap-1 p-1 hover:bg-accent rounded-sm transition-colors"
              onClick={() => {
                setShowProfile(!showProfile)
                setShowNotifications(false)
              }}
              whileTap={{ scale: 0.95 }}
            >
              <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-primary" />
              </div>
              <ChevronDown className="w-3 h-3 text-muted-foreground hidden sm:block" />
            </motion.button>

            <AnimatePresence>
              {showProfile && (
                <motion.div
                  className="absolute right-0 top-full mt-1 w-40 bg-card border border-border/50 rounded-sm shadow-lg violet-glow-sm overflow-hidden z-50"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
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
                    <button
                      onClick={handleSignOut}
                      className="w-full text-left px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10 rounded-sm transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Notification Popup - Full Width Top Center */}
      <AnimatePresence>
        {showNotifications && (
          <>
            {/* Backdrop */}
            <motion.div
              className="fixed inset-0 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowNotifications(false)}
            />

            {/* Notification Panel */}
            <motion.div
              className="fixed top-12 left-0 right-0 z-50 p-2"
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
            >
              <div className="w-full max-w-2xl mx-auto bg-card border border-border/50 rounded-sm shadow-lg violet-glow overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-2 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-primary" />
                    <h3 className="text-xs font-semibold text-foreground">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-primary/20 text-primary text-[10px] font-medium rounded-sm">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="px-2 py-1 text-[10px] text-primary hover:bg-primary/10 rounded-sm transition-colors"
                      >
                        Mark all read
                      </button>
                    )}
                    {notifications.length > 0 && (
                      <button
                        onClick={clearAll}
                        className="px-2 py-1 text-[10px] text-muted-foreground hover:bg-accent rounded-sm transition-colors"
                      >
                        Clear all
                      </button>
                    )}
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="p-1 hover:bg-accent rounded-sm transition-colors"
                    >
                      <X className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>

                {/* Notifications List */}
                <div className="max-h-80 overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center">
                      <div className="w-10 h-10 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-2">
                        <Bell className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <p className="text-xs text-muted-foreground">No notifications</p>
                    </div>
                  ) : (
                    <div className="p-2 space-y-1">
                      {notifications.map((notification) => (
                        <motion.div
                          key={notification.id}
                          className={cn(
                            "flex items-start gap-2 p-2 rounded-sm transition-colors group cursor-pointer",
                            notification.read ? "bg-transparent hover:bg-accent/50" : "bg-primary/5 hover:bg-primary/10"
                          )}
                          onClick={() => markAsRead(notification.id)}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                        >
                          {/* Icon */}
                          <div className="w-8 h-8 rounded-sm bg-background flex items-center justify-center flex-shrink-0">
                            {getNotificationIcon(notification.type)}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className={cn(
                                "text-xs truncate",
                                notification.read ? "text-foreground" : "text-foreground font-medium"
                              )}>
                                {notification.title}
                              </p>
                              {!notification.read && (
                                <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {notification.message}
                            </p>
                            <p className="text-[9px] text-muted-foreground/70 mt-0.5">
                              {notification.time}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!notification.read && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  markAsRead(notification.id)
                                }}
                                className="p-1 hover:bg-primary/20 rounded-sm transition-colors"
                                title="Mark as read"
                              >
                                <Check className="w-3 h-3 text-primary" />
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                deleteNotification(notification.id)
                              }}
                              className="p-1 hover:bg-destructive/20 rounded-sm transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer */}
                {notifications.length > 0 && (
                  <div className="p-2 border-t border-border/50">
                    <button className="w-full py-1.5 text-[10px] text-primary hover:bg-primary/10 rounded-sm transition-colors text-center">
                      View All Notifications
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
