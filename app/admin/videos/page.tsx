"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import Image from "next/image"
import { GlowButton } from "@/components/glow-button"
import { mockVideos, formatViews, formatDate } from "@/lib/mock-data"
import {
  Search,
  Filter,
  Plus,
  MoreVertical,
  Edit,
  Trash2,
  Eye,
  Play,
  Grid3X3,
  List
} from "lucide-react"
import Link from "next/link"

type ViewMode = "grid" | "table"
type StatusFilter = "all" | "published" | "draft"

export default function VideosPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<ViewMode>("table")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [selectedVideos, setSelectedVideos] = useState<string[]>([])

  const filteredVideos = mockVideos.filter(video => {
    const matchesSearch = video.title.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === "all" || video.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const toggleVideoSelection = (id: string) => {
    setSelectedVideos(prev =>
      prev.includes(id) ? prev.filter(v => v !== id) : [...prev, id]
    )
  }

  return (
    <div className="p-2 space-y-3">
      {/* Header Actions */}
      <motion.div
        className="flex flex-col sm:flex-row gap-2"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search videos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-8 pl-8 pr-3 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="h-8 px-2 text-xs bg-card border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground"
          >
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>

          <div className="flex border border-border/50 rounded-sm overflow-hidden">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 transition-colors ${
                viewMode === "grid" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 transition-colors ${
                viewMode === "table" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <Link href="/admin/upload">
            <GlowButton size="sm">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Video</span>
            </GlowButton>
          </Link>
        </div>
      </motion.div>

      {/* Bulk Actions */}
      {selectedVideos.length > 0 && (
        <motion.div
          className="flex items-center gap-2 p-2 bg-primary/10 border border-primary/30 rounded-sm"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
        >
          <span className="text-xs text-foreground">{selectedVideos.length} selected</span>
          <div className="flex-1" />
          <GlowButton variant="outline" size="sm">
            <Edit className="w-3.5 h-3.5" />
            Edit
          </GlowButton>
          <GlowButton variant="destructive" size="sm">
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </GlowButton>
        </motion.div>
      )}

      {/* Videos List */}
      {viewMode === "table" ? (
        <motion.div
          className="rounded-sm bg-card border border-border/50 overflow-hidden"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="w-8 p-2">
                    <input
                      type="checkbox"
                      checked={selectedVideos.length === filteredVideos.length}
                      onChange={() =>
                        setSelectedVideos(
                          selectedVideos.length === filteredVideos.length
                            ? []
                            : filteredVideos.map(v => v.id)
                        )
                      }
                      className="rounded-sm"
                    />
                  </th>
                  <th className="text-left p-2 font-medium text-muted-foreground">Video</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden sm:table-cell">Status</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden md:table-cell">Views</th>
                  <th className="text-left p-2 font-medium text-muted-foreground hidden lg:table-cell">Date</th>
                  <th className="w-10 p-2"></th>
                </tr>
              </thead>
              <tbody>
                {filteredVideos.map((video, index) => (
                  <motion.tr
                    key={video.id}
                    className="border-b border-border/30 last:border-0 hover:bg-accent/30 transition-colors"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <td className="p-2">
                      <input
                        type="checkbox"
                        checked={selectedVideos.includes(video.id)}
                        onChange={() => toggleVideoSelection(video.id)}
                        className="rounded-sm"
                      />
                    </td>
                    <td className="p-2">
                      <div className="flex items-center gap-2">
                        <div className="relative w-16 h-10 rounded-sm overflow-hidden flex-shrink-0 group">
                          <Image
                            src={video.thumbnail}
                            alt={video.title}
                            fill
                            className="object-cover"
                          />
                          <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Play className="w-4 h-4 text-foreground" />
                          </div>
                          <span className="absolute bottom-0.5 right-0.5 bg-background/90 text-[9px] px-1 rounded-sm">
                            {video.duration}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-foreground font-medium truncate max-w-[200px]">{video.title}</p>
                          <p className="text-muted-foreground text-[10px]">{video.channelName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-2 hidden sm:table-cell">
                      <span className={`inline-flex px-1.5 py-0.5 rounded-sm text-[10px] font-medium ${
                        video.status === "published"
                          ? "bg-green-500/10 text-green-500"
                          : "bg-yellow-500/10 text-yellow-500"
                      }`}>
                        {video.status}
                      </span>
                    </td>
                    <td className="p-2 hidden md:table-cell text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {formatViews(video.views)}
                      </div>
                    </td>
                    <td className="p-2 hidden lg:table-cell text-muted-foreground">
                      {formatDate(video.uploadDate)}
                    </td>
                    <td className="p-2">
                      <div className="relative group">
                        <button className="p-1 hover:bg-accent rounded-sm transition-colors">
                          <MoreVertical className="w-4 h-4 text-muted-foreground" />
                        </button>
                        <div className="absolute right-0 top-full mt-1 w-32 bg-card border border-border/50 rounded-sm shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                          <button className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-accent transition-colors">
                            <Edit className="w-3 h-3" />
                            Edit
                          </button>
                          <button className="w-full flex items-center gap-2 px-2 py-1.5 text-xs hover:bg-accent transition-colors">
                            <Eye className="w-3 h-3" />
                            View
                          </button>
                          <button className="w-full flex items-center gap-2 px-2 py-1.5 text-xs text-destructive hover:bg-destructive/10 transition-colors">
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </div>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      ) : (
        <motion.div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
        >
          {filteredVideos.map((video, index) => (
            <motion.div
              key={video.id}
              className="group rounded-sm bg-card border border-border/50 overflow-hidden hover:border-primary/30 transition-colors"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <div className="relative aspect-video">
                <Image
                  src={video.thumbnail}
                  alt={video.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-background/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <button className="p-1.5 bg-card/80 rounded-sm hover:bg-card transition-colors">
                    <Edit className="w-3.5 h-3.5 text-foreground" />
                  </button>
                  <button className="p-1.5 bg-card/80 rounded-sm hover:bg-card transition-colors">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </button>
                </div>
                <span className="absolute bottom-1 right-1 bg-background/90 text-[9px] px-1 rounded-sm">
                  {video.duration}
                </span>
                <span className={`absolute top-1 left-1 px-1 py-0.5 rounded-sm text-[9px] font-medium ${
                  video.status === "published"
                    ? "bg-green-500/80 text-white"
                    : "bg-yellow-500/80 text-white"
                }`}>
                  {video.status}
                </span>
              </div>
              <div className="p-2">
                <p className="text-xs font-medium text-foreground line-clamp-2">{video.title}</p>
                <p className="text-[10px] text-muted-foreground mt-1">
                  {formatViews(video.views)} views
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Empty State */}
      {filteredVideos.length === 0 && (
        <motion.div
          className="p-8 text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <Filter className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">No videos found</p>
          <p className="text-xs text-muted-foreground mt-1">Try adjusting your filters</p>
        </motion.div>
      )}
    </div>
  )
}
