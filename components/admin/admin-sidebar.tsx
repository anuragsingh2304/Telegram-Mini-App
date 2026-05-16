"use client"

import { motion, AnimatePresence } from "framer-motion"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { cn } from "@/lib/utils"
import { createClient } from "@/lib/supabase/client"
import {
  LayoutDashboard,
  Video,
  Upload,
  Users,
  Megaphone,
  Bot,
  Clapperboard,
  Palette,
  LogOut,
  X,
  ChevronLeft,
  Send,
  UserPlus,
  Settings,
  Link2
} from "lucide-react"

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard",        href: "/admin" },
  { icon: Video,           label: "Videos",           href: "/admin/videos" },
  { icon: Clapperboard,    label: "Converted Videos", href: "/admin/converted-videos" },
  { icon: Upload,          label: "Upload",           href: "/admin/upload" },
  { icon: Users,           label: "Channels",         href: "/admin/channels" },
  { icon: Send,            label: "Broadcast",        href: "/admin/broadcast" },
  { icon: UserPlus,        label: "Sponsor",          href: "/admin/sponsor" },
  { icon: Link2,           label: "Link Shortener",   href: "/admin/links" },
  { icon: Megaphone,       label: "Ads Settings",     href: "/admin/ads" },
  { icon: Bot,             label: "Bot Settings",     href: "/admin/bot" },
  { icon: Users,           label: "Telegram Users",   href: "/admin/telegram-users" },
  { icon: Settings,        label: "Settings",         href: "/admin/settings" },
  { icon: Palette,         label: "Themes",           href: "/admin/themes" },
]

interface AdminSidebarProps {
  isOpen: boolean
  onClose: () => void
  isCollapsed?: boolean
  onToggleCollapse?: () => void
}

export function AdminSidebar({ isOpen, onClose, isCollapsed = false, onToggleCollapse }: AdminSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
    router.refresh()
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="h-12 flex items-center justify-between px-2 border-b border-border/50">
        {!isCollapsed && (
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-sm bg-primary flex items-center justify-center violet-glow-sm">
              <span className="text-[10px] font-bold text-primary-foreground">TS</span>
            </div>
            <span className="text-sm font-semibold text-foreground">Admin</span>
          </div>
        )}
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-accent rounded-sm transition-colors lg:hidden"
        >
          <X className="w-4 h-4 text-foreground" />
        </button>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="p-1.5 hover:bg-accent rounded-sm transition-colors hidden lg:flex"
          >
            <ChevronLeft className={cn("w-4 h-4 text-foreground transition-transform", isCollapsed && "rotate-180")} />
          </button>
        )}
      </div>

      {/* Menu */}
      <nav className="flex-1 p-2 flex flex-col gap-y-0.5 overflow-y-auto">
        {menuItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link key={item.href} href={item.href} onClick={onClose}>
              <motion.div
                className={cn(
                  "flex items-center gap-2 px-2 py-[5px] rounded-sm transition-colors relative",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  isCollapsed && "justify-center"
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isActive && (
                  <motion.div
                    className="absolute inset-0 bg-primary/10 rounded-sm"
                    layoutId="activeTab"
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                )}
                <item.icon className={cn("w-[22px] h-[22px] shrink-0 relative z-10", isActive && "text-primary")} />
                {!isCollapsed && (
                  <span className="text-[18px] font-medium leading-none relative z-10 truncate">{item.label}</span>
                )}
                {isActive && !isCollapsed && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 bg-primary rounded-full" />
                )}
              </motion.div>
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-2 border-t border-border/50">
        <motion.button
          onClick={handleSignOut}
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded-sm text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors w-full",
            isCollapsed && "justify-center"
          )}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <LogOut className="w-[22px] h-[22px]" />
          {!isCollapsed && <span className="text-[18px] font-medium">Logout</span>}
        </motion.button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile Overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            className="fixed left-0 top-0 bottom-0 w-52 bg-card border-r border-border/50 z-50 lg:hidden"
            initial={{ x: -208 }}
            animate={{ x: 0 }}
            exit={{ x: -208 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <SidebarContent />
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block bg-card border-r border-border/50 transition-all duration-300",
          isCollapsed ? "w-14" : "w-52"
        )}
      >
        <SidebarContent />
      </aside>
    </>
  )
}
