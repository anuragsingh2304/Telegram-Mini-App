"use client"

export const dynamic = "force-dynamic"

import { motion } from "framer-motion"
import { useState, useEffect, useCallback, useRef } from "react"
import {
  Users, Search, RefreshCw, Loader2, ChevronUp, ChevronDown,
  ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight,
  Crown, ShieldOff, Trash2, Copy, Check, UserCheck, UserX,
  UserPlus, Eye,
} from "lucide-react"

// ── Types ─────────────────────────────────────────────────────────────────────

interface TelegramUser {
  id: string
  telegram_id: number
  username: string | null
  first_name: string
  last_name: string | null
  is_premium: boolean
  is_blocked: boolean
  language_code: string | null
  joined_at: string
  last_active_at: string
  total_views?: number
}

interface Stats {
  total: number
  today_registered: number
  today_active: number
  today_inactive: number
  premium: number
  blocked: number
}

interface ApiResponse {
  ok: boolean
  users: TelegramUser[]
  count: number
  page: number
  limit: number
  total_pages: number
  stats: Stats
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60)   return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60)   return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24)   return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30)   return `${d}d ago`
  return new Date(iso).toLocaleDateString()
}

function initials(user: TelegramUser): string {
  return ((user.first_name?.[0] ?? "") + (user.last_name?.[0] ?? "")).toUpperCase() || "?"
}

const AVATAR_COLORS = [
  "bg-violet-500/20 text-violet-300",
  "bg-blue-500/20 text-blue-300",
  "bg-emerald-500/20 text-emerald-300",
  "bg-amber-500/20 text-amber-300",
  "bg-rose-500/20 text-rose-300",
  "bg-cyan-500/20 text-cyan-300",
]
function avatarColor(id: number): string {
  return AVATAR_COLORS[id % AVATAR_COLORS.length]
}

// ── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({
  label, value, icon: Icon, color, sub,
}: {
  label: string
  value: number
  icon: React.ElementType
  color: string
  sub?: string
}) {
  return (
    <motion.div
      className="bg-card border border-border/50 rounded-lg p-3 flex flex-col gap-1"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground font-medium leading-tight">{label}</span>
        <div className={`w-6 h-6 rounded-md flex items-center justify-center ${color}`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <p className="text-xl font-bold text-foreground leading-none">{value.toLocaleString()}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </motion.div>
  )
}

// ── Sort Header ───────────────────────────────────────────────────────────────

function SortTh({
  label, field, sort, dir, onSort,
}: {
  label: string
  field: string
  sort: string
  dir: string
  onSort: (f: string) => void
}) {
  const active = sort === field
  return (
    <th
      className="px-3 py-2 text-left text-[11px] text-muted-foreground font-medium cursor-pointer select-none hover:text-foreground transition-colors whitespace-nowrap"
      onClick={() => onSort(field)}
    >
      <div className="flex items-center gap-1">
        {label}
        <span className="flex flex-col">
          <ChevronUp   className={`w-2.5 h-2.5 -mb-0.5 ${active && dir === "asc"  ? "text-primary" : "opacity-30"}`} />
          <ChevronDown className={`w-2.5 h-2.5 -mt-0.5 ${active && dir === "desc" ? "text-primary" : "opacity-30"}`} />
        </span>
      </div>
    </th>
  )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function Pagination({
  page, totalPages, limit, total, onPage, onLimit,
}: {
  page: number
  totalPages: number
  limit: number
  total: number
  onPage: (p: number) => void
  onLimit: (l: number) => void
}) {
  const pages: (number | "...")[] = []
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i)
  } else {
    pages.push(1)
    if (page > 3) pages.push("...")
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i)
    if (page < totalPages - 2) pages.push("...")
    pages.push(totalPages)
  }

  const from = (page - 1) * limit + 1
  const to   = Math.min(page * limit, total)

  return (
    <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/50 flex-wrap">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Rows per page:</span>
        <select
          value={limit}
          onChange={(e) => onLimit(Number(e.target.value))}
          className="bg-background border border-border/50 rounded px-1.5 py-0.5 text-xs text-foreground focus:outline-none focus:border-primary/50"
        >
          {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <span className="hidden sm:inline">
          {from}–{to} of {total.toLocaleString()}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onPage(1)} disabled={page === 1}
          className="p-1 rounded hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        ><ChevronsLeft className="w-3.5 h-3.5" /></button>
        <button
          onClick={() => onPage(page - 1)} disabled={page === 1}
          className="p-1 rounded hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        ><ChevronLeft className="w-3.5 h-3.5" /></button>

        {pages.map((p, i) =>
          p === "..." ? (
            <span key={`e${i}`} className="px-1 text-xs text-muted-foreground">…</span>
          ) : (
            <button
              key={p}
              onClick={() => onPage(p as number)}
              className={`min-w-[26px] h-6 text-xs rounded transition-colors ${
                p === page
                  ? "bg-primary text-primary-foreground font-semibold"
                  : "hover:bg-accent text-muted-foreground"
              }`}
            >{p}</button>
          )
        )}

        <button
          onClick={() => onPage(page + 1)} disabled={page === totalPages}
          className="p-1 rounded hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        ><ChevronRight className="w-3.5 h-3.5" /></button>
        <button
          onClick={() => onPage(totalPages)} disabled={page === totalPages}
          className="p-1 rounded hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        ><ChevronsRight className="w-3.5 h-3.5" /></button>
      </div>
    </div>
  )
}

// ── Copy Button ───────────────────────────────────────────────────────────────

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}
      className="p-0.5 hover:bg-accent rounded transition-colors"
      title="Copy"
    >
      {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3 text-muted-foreground/60" />}
    </button>
  )
}

// ── FILTERS ───────────────────────────────────────────────────────────────────

const FILTERS = [
  { key: "all",         label: "All" },
  { key: "active_today",label: "Active Today" },
  { key: "inactive",    label: "Inactive" },
  { key: "new_today",   label: "New Today" },
  { key: "premium",     label: "Premium" },
  { key: "blocked",     label: "Blocked" },
]

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function TelegramUsersPage() {
  const [users, setUsers]         = useState<TelegramUser[]>([])
  const [stats, setStats]         = useState<Stats | null>(null)
  const [total, setTotal]         = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [filter, setFilter]       = useState("all")
  const [sort, setSort]           = useState("joined_at")
  const [dir, setDir]             = useState("desc")
  const [page, setPage]           = useState(1)
  const [limit, setLimit]         = useState(25)
  const [selected, setSelected]   = useState<Set<string>>(new Set())
  const [deleting, setDeleting]   = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(search)
      setPage(1)
    }, 350)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [search])

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort,
        dir,
        filter,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      })
      const res = await fetch(`/api/telegram/users?${params}`)
      if (res.ok) {
        const json: ApiResponse = await res.json()
        setUsers(json.users ?? [])
        setTotal(json.count ?? 0)
        setTotalPages(json.total_pages ?? 1)
        if (json.stats) setStats(json.stats)
      }
    } catch (err) {
      console.error("[v0] fetchUsers error:", err)
    }
    setLoading(false)
    setSelected(new Set())
  }, [page, limit, sort, dir, filter, debouncedSearch])

  useEffect(() => { fetchUsers() }, [fetchUsers])

  function toggleSort(field: string) {
    if (sort === field) setDir((d) => (d === "asc" ? "desc" : "asc"))
    else { setSort(field); setDir("desc") }
    setPage(1)
  }

  function toggleRow(id: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelected((prev) =>
      prev.size === users.length ? new Set() : new Set(users.map((u) => u.id))
    )
  }

  async function deleteSelected() {
    if (!selected.size) return
    if (!confirm(`Delete ${selected.size} user(s)?`)) return
    setDeleting(true)
    await fetch(`/api/telegram/users?ids=${[...selected].join(",")}`, { method: "DELETE" })
    setDeleting(false)
    fetchUsers()
  }

  async function toggleBlock(user: TelegramUser) {
    await fetch("/api/telegram/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: user.id, is_blocked: !user.is_blocked }),
    })
    fetchUsers()
  }

  return (
    <div className="p-3 space-y-3 min-h-0">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          <h1 className="text-base font-bold text-foreground">Telegram Users</h1>
          <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-primary/10 text-primary rounded">
            {stats?.total.toLocaleString() ?? "—"}
          </span>
        </div>
        <button
          onClick={() => fetchUsers()}
          disabled={loading}
          className="p-1.5 hover:bg-accent rounded transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 text-muted-foreground ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <StatCard label="Total Users"      value={stats.total}            icon={Users}     color="bg-primary/10 text-primary" />
          <StatCard label="Today Registered" value={stats.today_registered} icon={UserPlus}  color="bg-emerald-500/10 text-emerald-400" sub="new today" />
          <StatCard label="Active Today"     value={stats.today_active}     icon={UserCheck} color="bg-blue-500/10 text-blue-400" sub="used bot today" />
          <StatCard label="Inactive Today"   value={stats.today_inactive}   icon={UserX}     color="bg-orange-500/10 text-orange-400" sub="not seen today" />
          <StatCard label="Premium"          value={stats.premium}          icon={Crown}     color="bg-amber-500/10 text-amber-400" sub="telegram premium" />
          <StatCard label="Blocked"          value={stats.blocked}          icon={ShieldOff} color="bg-rose-500/10 text-rose-400" sub="access revoked" />
        </div>
      )}

      {/* Search + Filter */}
      <div className="flex flex-col gap-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, @username or Telegram ID..."
            className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-md focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => { setFilter(f.key); setPage(1) }}
              className={`px-2.5 py-1 rounded text-[11px] font-medium whitespace-nowrap transition-colors shrink-0 ${
                filter === f.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 px-3 py-2 bg-primary/5 border border-primary/20 rounded-md"
        >
          <span className="text-xs text-primary font-medium">{selected.size} selected</span>
          <button
            onClick={deleteSelected}
            disabled={deleting}
            className="ml-auto flex items-center gap-1.5 px-2.5 py-1 text-xs text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded transition-colors disabled:opacity-50"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            Delete selected
          </button>
        </motion.div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-10">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
        </div>
      ) : users.length === 0 ? (
        <div className="py-10 text-center">
          <Users className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">
            {search || filter !== "all" ? "No users match your filters" : "No Telegram users yet"}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="overflow-x-auto rounded-md border border-border/50">
            <table className="w-full text-xs min-w-[640px]">
              <thead>
                <tr className="bg-muted/30 border-b border-border/50">
                  <th className="px-3 py-2 w-8">
                    <input
                      type="checkbox"
                      checked={selected.size === users.length && users.length > 0}
                      onChange={toggleAll}
                      className="w-3.5 h-3.5 accent-primary"
                    />
                  </th>
                  <SortTh label="User"       field="first_name"     sort={sort} dir={dir} onSort={toggleSort} />
                  <SortTh label="Telegram ID" field="telegram_id"   sort={sort} dir={dir} onSort={toggleSort} />
                  <th className="px-3 py-2 text-left text-[11px] text-muted-foreground font-medium">Language</th>
                  <th className="px-3 py-2 text-left text-[11px] text-muted-foreground font-medium">Status</th>
                  <SortTh label="Joined"      field="joined_at"     sort={sort} dir={dir} onSort={toggleSort} />
                  <SortTh label="Last Active" field="last_active_at" sort={sort} dir={dir} onSort={toggleSort} />
                  <th className="px-3 py-2 text-right text-[11px] text-muted-foreground font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, i) => (
                  <motion.tr
                    key={user.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.015 }}
                    className={`border-b border-border/30 transition-colors ${
                      selected.has(user.id) ? "bg-primary/5" : "hover:bg-accent/20"
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selected.has(user.id)}
                        onChange={() => toggleRow(user.id)}
                        className="w-3.5 h-3.5 accent-primary"
                      />
                    </td>

                    {/* User */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${avatarColor(user.telegram_id)}`}>
                          {initials(user)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <p className="font-medium text-foreground truncate max-w-[100px]">
                              {[user.first_name, user.last_name].filter(Boolean).join(" ")}
                            </p>
                            {user.is_premium && <Crown className="w-3 h-3 text-amber-400 shrink-0" />}
                          </div>
                          {user.username && (
                            <p className="text-[10px] text-muted-foreground truncate">@{user.username}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Telegram ID */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <code className="text-[10px] bg-muted/50 px-1.5 py-0.5 rounded font-mono text-muted-foreground">
                          {user.telegram_id}
                        </code>
                        <CopyBtn text={String(user.telegram_id)} />
                      </div>
                    </td>

                    {/* Language */}
                    <td className="px-3 py-2">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground uppercase tracking-wide">
                        {user.language_code ?? "—"}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-3 py-2">
                      {user.is_blocked ? (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                          <ShieldOff className="w-2.5 h-2.5" />Blocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <Eye className="w-2.5 h-2.5" />Active
                        </span>
                      )}
                    </td>

                    {/* Joined */}
                    <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                      {new Date(user.joined_at).toLocaleDateString()}
                    </td>

                    {/* Last Active */}
                    <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                      {timeAgo(user.last_active_at)}
                    </td>

                    {/* Actions */}
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => toggleBlock(user)}
                          title={user.is_blocked ? "Unblock" : "Block"}
                          className={`p-1 rounded transition-colors ${
                            user.is_blocked
                              ? "hover:bg-emerald-500/10 text-emerald-400"
                              : "hover:bg-rose-500/10 text-muted-foreground hover:text-rose-400"
                          }`}
                        >
                          {user.is_blocked ? <UserCheck className="w-3.5 h-3.5" /> : <ShieldOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={async () => {
                            if (!confirm(`Delete user ${user.first_name}?`)) return
                            await fetch(`/api/telegram/users?ids=${user.id}`, { method: "DELETE" })
                            fetchUsers()
                          }}
                          className="p-1 rounded hover:bg-rose-500/10 text-muted-foreground hover:text-rose-400 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <Pagination
            page={page}
            totalPages={totalPages}
            limit={limit}
            total={total}
            onPage={(p) => setPage(p)}
            onLimit={(l) => { setLimit(l); setPage(1) }}
          />
        </div>
      )}
    </div>
  )
}
