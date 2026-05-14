"use client"

export const dynamic = "force-dynamic"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { SettingsCard, SettingsField } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import type { Channel } from "@/lib/types/database"
import {
  Video,
  Image as ImageIcon,
  Link as LinkIcon,
  Tag,
  Save,
  Eye,
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Hash,
  AlignLeft,
  Tv2,
  Clock,
  ChevronDown
} from "lucide-react"

type PublishStatus = "idle" | "saving" | "saved" | "error"

export default function UploadPage() {
  const router = useRouter()
  const supabase = createClient()

  // Form state
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [directUrl, setDirectUrl] = useState("")
  const [thumbnailUrl, setThumbnailUrl] = useState("")
  const [duration, setDuration] = useState("")
  const [selectedChannel, setSelectedChannel] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")
  const [status, setStatus] = useState<"draft" | "published">("draft")

  // Video file drag state
  const [videoDragging, setVideoDragging] = useState(false)
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
  const [videoUploading, setVideoUploading] = useState(false)

  // Thumbnail drag state
  const [thumbDragging, setThumbDragging] = useState(false)
  const [thumbFile, setThumbFile] = useState<File | null>(null)
  const [thumbPreview, setThumbPreview] = useState<string | null>(null)

  // Data
  const [channels, setChannels] = useState<Channel[]>([])
  const [loadingChannels, setLoadingChannels] = useState(true)
  const [publishStatus, setPublishStatus] = useState<PublishStatus>("idle")
  const [errorMsg, setErrorMsg] = useState("")

  const videoInputRef = useRef<HTMLInputElement>(null)
  const thumbInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetchChannels()
  }, [])

  async function fetchChannels() {
    setLoadingChannels(true)
    const { data } = await supabase.from("channels").select("*").order("name")
    if (data) {
      setChannels(data)
      if (data.length > 0) setSelectedChannel(data[0].id)
    }
    setLoadingChannels(false)
  }

  function handleVideoFile(file: File) {
    if (!file.type.startsWith("video/")) return
    setVideoFile(file)
    // Simulate upload progress
    setVideoUploading(true)
    setVideoUploadProgress(0)
    const interval = setInterval(() => {
      setVideoUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setVideoUploading(false)
          return 100
        }
        return prev + Math.random() * 15
      })
    }, 200)
  }

  function handleThumbFile(file: File) {
    if (!file.type.startsWith("image/")) return
    setThumbFile(file)
    const reader = new FileReader()
    reader.onload = e => setThumbPreview(e.target?.result as string)
    reader.readAsDataURL(file)
  }

  function addTag() {
    const t = tagInput.trim().replace(/^#/, "")
    if (t && !tags.includes(t)) {
      setTags([...tags, t])
      setTagInput("")
    }
  }

  function removeTag(tag: string) {
    setTags(tags.filter(t => t !== tag))
  }

  async function handleSubmit(publishAs: "draft" | "published") {
    if (!title.trim()) { setErrorMsg("Title is required."); return }
    if (!directUrl && !videoFile) { setErrorMsg("Provide a video URL or upload a file."); return }

    setPublishStatus("saving")
    setErrorMsg("")
    setStatus(publishAs)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setPublishStatus("error"); setErrorMsg("Not authenticated."); return }

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      video_url: directUrl.trim() || videoFile?.name || null,
      thumbnail_url: thumbnailUrl.trim() || null,
      duration: duration.trim() || "0:00",
      channel_id: selectedChannel || null,
      tags,
      status: publishAs,
      views: 0,
      likes: 0,
      user_id: user.id
    }

    const { error } = await supabase.from("videos").insert(payload)
    if (error) {
      setPublishStatus("error")
      setErrorMsg(error.message)
    } else {
      setPublishStatus("saved")
      setTimeout(() => {
        router.push("/admin/videos")
        router.refresh()
      }, 800)
    }
  }

  const inputClass = "w-full h-8 px-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"
  const textareaClass = "w-full px-3 py-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none transition-colors"

  return (
    <div className="p-2 space-y-2 max-w-3xl mx-auto">

      {/* Error banner */}
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded-sm text-destructive text-xs"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errorMsg}
            <button onClick={() => setErrorMsg("")} className="ml-auto">
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Video Upload */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <SettingsCard
          title="Video File"
          description="Upload a video file or provide a direct URL"
          icon={<Video className="w-4 h-4 text-primary" />}
        >
          {videoFile ? (
            <div className="rounded-sm border border-border/50 bg-background p-2 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <Video className="w-4 h-4 text-primary shrink-0" />
                  <span className="text-xs text-foreground truncate">{videoFile.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                  </span>
                </div>
                <button
                  onClick={() => { setVideoFile(null); setVideoUploadProgress(0) }}
                  className="p-0.5 text-muted-foreground hover:text-destructive transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {videoUploading ? (
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>Uploading...</span>
                    <span>{Math.min(100, Math.round(videoUploadProgress))}%</span>
                  </div>
                  <div className="h-1 bg-border/50 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-primary rounded-full"
                      animate={{ width: `${Math.min(100, videoUploadProgress)}%` }}
                      transition={{ ease: "linear" }}
                    />
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[10px] text-green-400">
                  <CheckCircle2 className="w-3 h-3" />
                  Upload complete
                </div>
              )}
            </div>
          ) : (
            <div
              onDragOver={e => { e.preventDefault(); setVideoDragging(true) }}
              onDragLeave={() => setVideoDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setVideoDragging(false)
                const f = e.dataTransfer.files[0]
                if (f) handleVideoFile(f)
              }}
              onClick={() => videoInputRef.current?.click()}
              className={`flex flex-col items-center justify-center gap-2 h-28 border-2 border-dashed rounded-sm cursor-pointer transition-colors ${
                videoDragging ? "border-primary bg-primary/5" : "border-border/50 hover:border-primary/40 hover:bg-primary/5"
              }`}
            >
              <Upload className={`w-6 h-6 transition-colors ${videoDragging ? "text-primary" : "text-muted-foreground"}`} />
              <div className="text-center">
                <p className="text-xs text-foreground font-medium">Drop video here or click to browse</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">MP4, WebM, MOV • Max 500MB</p>
              </div>
              <input ref={videoInputRef} type="file" accept="video/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleVideoFile(f) }} />
            </div>
          )}

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/40" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-2 text-[10px] text-muted-foreground bg-card">or use direct URL</span>
            </div>
          </div>

          <SettingsField label="Direct Video URL">
            <div className="relative">
              <LinkIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="url"
                value={directUrl}
                onChange={e => setDirectUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"
              />
            </div>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      {/* Thumbnail Upload */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <SettingsCard
          title="Thumbnail"
          description="Upload a thumbnail image or provide a URL (16:9 recommended)"
          icon={<ImageIcon className="w-4 h-4 text-primary" />}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {/* Drop zone */}
            <div
              onDragOver={e => { e.preventDefault(); setThumbDragging(true) }}
              onDragLeave={() => setThumbDragging(false)}
              onDrop={e => {
                e.preventDefault()
                setThumbDragging(false)
                const f = e.dataTransfer.files[0]
                if (f) handleThumbFile(f)
              }}
              onClick={() => thumbInputRef.current?.click()}
              className={`relative flex flex-col items-center justify-center gap-1.5 h-24 border-2 border-dashed rounded-sm cursor-pointer transition-colors overflow-hidden ${
                thumbDragging ? "border-primary bg-primary/5" : "border-border/50 hover:border-primary/40 hover:bg-primary/5"
              }`}
            >
              {thumbPreview ? (
                <>
                  <img src={thumbPreview} alt="Thumbnail preview" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                    <p className="text-xs text-white">Change thumbnail</p>
                  </div>
                </>
              ) : (
                <>
                  <ImageIcon className="w-5 h-5 text-muted-foreground" />
                  <p className="text-[10px] text-muted-foreground text-center">Drop image or click</p>
                </>
              )}
              <input ref={thumbInputRef} type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleThumbFile(f) }} />
            </div>

            {/* Thumbnail URL */}
            <div className="space-y-1 flex flex-col justify-center">
              <label className="text-xs text-muted-foreground">Thumbnail URL</label>
              <div className="relative">
                <LinkIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="url"
                  value={thumbnailUrl}
                  onChange={e => {
                    setThumbnailUrl(e.target.value)
                    if (e.target.value) setThumbPreview(e.target.value)
                  }}
                  placeholder="https://example.com/thumb.jpg"
                  className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"
                />
              </div>
              {thumbPreview && (
                <button
                  onClick={() => { setThumbPreview(null); setThumbFile(null); setThumbnailUrl("") }}
                  className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive transition-colors mt-1"
                >
                  <X className="w-3 h-3" /> Remove thumbnail
                </button>
              )}
            </div>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Video Details */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <SettingsCard
          title="Video Details"
          description="Provide information about your video"
          icon={<AlignLeft className="w-4 h-4 text-primary" />}
        >
          <SettingsField label="Title *">
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Enter a descriptive title"
              className={inputClass}
              maxLength={100}
            />
            <div className="text-right text-[10px] text-muted-foreground">{title.length}/100</div>
          </SettingsField>

          <SettingsField label="Description">
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Describe your video content..."
              rows={4}
              className={textareaClass}
              maxLength={2000}
            />
            <div className="text-right text-[10px] text-muted-foreground">{description.length}/2000</div>
          </SettingsField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <SettingsField label="Channel">
              <div className="relative">
                <Tv2 className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground z-10" />
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none z-10" />
                <select
                  value={selectedChannel}
                  onChange={e => setSelectedChannel(e.target.value)}
                  className="w-full h-8 pl-8 pr-6 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground appearance-none"
                  disabled={loadingChannels}
                >
                  {loadingChannels ? (
                    <option>Loading channels...</option>
                  ) : channels.length === 0 ? (
                    <option value="">No channels — create one first</option>
                  ) : (
                    channels.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))
                  )}
                </select>
              </div>
            </SettingsField>

            <SettingsField label="Duration">
              <div className="relative">
                <Clock className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="text"
                  value={duration}
                  onChange={e => setDuration(e.target.value)}
                  placeholder="e.g. 12:34"
                  className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"
                />
              </div>
            </SettingsField>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Tags */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <SettingsCard
          title="Tags"
          description="Add tags to help users discover your video"
          icon={<Tag className="w-4 h-4 text-primary" />}
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Hash className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addTag() } }}
                placeholder="Type a tag and press Enter"
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground transition-colors"
                maxLength={30}
              />
            </div>
            <GlowButton size="sm" onClick={addTag} type="button">
              Add
            </GlowButton>
          </div>

          <AnimatePresence>
            {tags.length > 0 && (
              <motion.div
                className="flex flex-wrap gap-1 mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                {tags.map(tag => (
                  <motion.span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-primary/10 text-primary border border-primary/20 rounded-sm"
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                  >
                    #{tag}
                    <button onClick={() => removeTag(tag)} className="hover:text-destructive transition-colors ml-0.5">
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </motion.span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </SettingsCard>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        className="flex flex-col sm:flex-row gap-2 pb-4"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <GlowButton
          variant="outline"
          className="flex-1"
          onClick={() => handleSubmit("draft")}
          disabled={publishStatus === "saving"}
          type="button"
        >
          {publishStatus === "saving" && status === "draft" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : publishStatus === "saved" && status === "draft" ? (
            <CheckCircle2 className="w-4 h-4 text-green-400" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
          {publishStatus === "saving" && status === "draft" ? "Saving..." : "Save as Draft"}
        </GlowButton>

        <GlowButton
          className="flex-1"
          onClick={() => handleSubmit("published")}
          disabled={publishStatus === "saving"}
          type="button"
        >
          {publishStatus === "saving" && status === "published" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : publishStatus === "saved" && status === "published" ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          {publishStatus === "saving" && status === "published" ? "Publishing..." :
           publishStatus === "saved" ? "Published!" : "Publish Video"}
        </GlowButton>
      </motion.div>
    </div>
  )
}
