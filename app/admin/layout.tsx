"use client"

import { useState } from "react"
import { AdminSidebar } from "@/components/admin/admin-sidebar"
import { AdminHeader } from "@/components/admin/admin-header"
import { usePathname } from "next/navigation"

function getPageTitle(pathname: string): string {
  if (pathname === "/admin") return "Dashboard"
  if (pathname === "/admin/videos") return "Videos"
  if (pathname === "/admin/converted-videos") return "Converted Videos"
  if (pathname.match(/^\/admin\/videos\/[^/]+\/stats$/)) return "Video Stats"
  if (pathname === "/admin/upload") return "Upload Video"
  if (pathname === "/admin/channels") return "Channels"
  if (pathname === "/admin/broadcast") return "Broadcast"
  if (pathname === "/admin/sponsor") return "Sponsor"
  if (pathname === "/admin/ads") return "Ads Settings"
  if (pathname === "/admin/bot") return "Bot Settings"
  if (pathname === "/admin/telegram-users") return "Telegram Users"
  if (pathname === "/admin/analytics") return "Analytics"
  if (pathname === "/admin/themes") return "Theme Settings"
  if (pathname === "/admin/settings") return "Settings"
  return "Admin"
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const pathname = usePathname()
  const title = getPageTitle(pathname)

  return (
    <div className="min-h-screen bg-background flex">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          title={title}
          onMenuToggle={() => setSidebarOpen(true)}
        />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
