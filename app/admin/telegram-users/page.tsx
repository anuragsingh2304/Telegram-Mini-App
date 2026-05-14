"use client"

export const dynamic = "force-dynamic"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback } from "react"
import { Users, Search, RefreshCw, Loader2 } from "lucide-react"

interface TelegramUser {
  id: string
  telegram_id: number
  username: string | null
  first_name: string
  last_name: string | null
  is_premium: boolean
  language_code: string | null
  joined_at: string
  last_active_at: string
}

export default function TelegramUsersPage() {
  const [users, setUsers] = useState<TelegramUser[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/telegram/users?limit=200")
      if (res.ok) {
        const json = await res.json()
        setUsers(json.users ?? [])
        setTotal(json.count ?? 0)
      }
    } catch (err) {
      console.error("[v0] fetchUsers error:", err)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const filtered = users.filter(
    (u) =>
      u.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.telegram_id.toString().includes(searchTerm)
  )

  return (
    <div className="p-2 space-y-3">
      {/* Header */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <h1 className="text-lg font-bold text-foreground">Telegram Users</h1>
          <span className="px-2 py-0.5 text-xs font-medium bg-primary/10 text-primary rounded-sm">
            {total}
          </span>
        </div>
        <button
          onClick={() => fetchUsers()}
          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-muted-foreground" />
        </button>
      </motion.div>

      {/* Search */}
      <motion.div
        className="relative"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.05 }}
      >
        <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by name, username or ID..."
          className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
        />
      </motion.div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-6 text-center">
          <Users className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            {searchTerm ? "No users match your search" : "No Telegram users yet"}
          </p>
        </div>
      ) : (
        <motion.div
          className="overflow-x-auto overflow-y-visible"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/50 sticky top-0 bg-card/50 backdrop-blur-sm">
                <th className="px-2 py-1.5 text-left text-muted-foreground font-medium">User</th>
                <th className="px-2 py-1.5 text-left text-muted-foreground font-medium">Telegram ID</th>
                <th className="px-2 py-1.5 text-left text-muted-foreground font-medium">Joined</th>
                <th className="px-2 py-1.5 text-left text-muted-foreground font-medium">Last Active</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => (
                <motion.tr
                  key={user.id}
                  className="border-b border-border/30 hover:bg-accent/30 transition-colors"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                >
                  <td className="px-2 py-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-bold text-primary">
                        {user.first_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground truncate">{user.first_name}</p>
                        {user.username && (
                          <p className="text-[10px] text-muted-foreground truncate">@{user.username}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-2">
                    <code className="text-[10px] bg-background px-1.5 py-0.5 rounded-sm font-mono text-muted-foreground">
                      {user.telegram_id}
                    </code>
                  </td>
                  <td className="px-2 py-2 text-muted-foreground">
                    {new Date(user.joined_at).toLocaleDateString()}
                  </td>
                  <td className="px-2 py-2 text-muted-foreground">
                    {new Date(user.last_active_at).toLocaleDateString()}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </motion.div>
      )}
    </div>
  )
}
