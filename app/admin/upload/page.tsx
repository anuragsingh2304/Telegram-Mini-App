"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import { UploadZone } from "@/components/upload-zone"
import { SettingsCard, SettingsField } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { mockChannels } from "@/lib/mock-data"
import {
  Video,
  Image as ImageIcon,
  Link as LinkIcon,
  Tag,
  Save,
  Eye,
  X
} from "lucide-react"

export default function UploadPage() {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [directUrl, setDirectUrl] = useState("")
  const [selectedChannel, setSelectedChannel] = useState(mockChannels[0].id)
  const [tags, setTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState("")

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()])
      setTagInput("")
    }
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter(t => t !== tag))
  }

  return (
    <div className="p-2 space-y-3 max-w-3xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <SettingsCard
          title="Video File"
          description="Upload your video file or provide a direct URL"
          icon={<Video className="w-4 h-4 text-primary" />}
        >
          <UploadZone
            accept="video/*"
            maxSize="500MB"
            label="Upload Video"
            description="MP4, WebM, MOV • Max 500MB"
          />

          <div className="relative my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/50" />
            </div>
            <div className="relative flex justify-center">
              <span className="px-2 text-[10px] text-muted-foreground bg-card">or</span>
            </div>
          </div>

          <SettingsField label="Direct Video URL">
            <div className="relative">
              <LinkIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                placeholder="https://example.com/video.mp4"
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <SettingsCard
          title="Thumbnail"
          description="Upload a thumbnail for your video"
          icon={<ImageIcon className="w-4 h-4 text-primary" />}
        >
          <UploadZone
            accept="image/*"
            maxSize="5MB"
            label="Upload Thumbnail"
            description="JPG, PNG, WebP • 16:9 ratio recommended"
          />
        </SettingsCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <SettingsCard
          title="Video Details"
          description="Add information about your video"
        >
          <SettingsField label="Title">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
              className="w-full h-8 px-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
            />
          </SettingsField>

          <SettingsField label="Description">
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Enter video description"
              rows={4}
              className="w-full px-3 py-2 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground resize-none"
            />
          </SettingsField>

          <SettingsField label="Channel">
            <select
              value={selectedChannel}
              onChange={(e) => setSelectedChannel(e.target.value)}
              className="w-full h-8 px-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground"
            >
              {mockChannels.map((channel) => (
                <option key={channel.id} value={channel.id}>
                  {channel.name}
                </option>
              ))}
            </select>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <SettingsCard
          title="Tags"
          description="Add tags to help users find your video"
          icon={<Tag className="w-4 h-4 text-primary" />}
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
              placeholder="Add a tag"
              className="flex-1 h-8 px-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
            />
            <GlowButton size="sm" onClick={addTag}>
              Add
            </GlowButton>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {tags.map((tag) => (
                <motion.span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] bg-primary/10 text-primary rounded-sm"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  #{tag}
                  <button
                    onClick={() => removeTag(tag)}
                    className="hover:text-destructive transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.span>
              ))}
            </div>
          )}
        </SettingsCard>
      </motion.div>

      {/* Action Buttons */}
      <motion.div
        className="flex gap-2 pt-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <GlowButton variant="outline" className="flex-1">
          <Eye className="w-4 h-4" />
          Save as Draft
        </GlowButton>
        <GlowButton className="flex-1">
          <Save className="w-4 h-4" />
          Publish Video
        </GlowButton>
      </motion.div>
    </div>
  )
}
