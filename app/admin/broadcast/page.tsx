"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { ToggleSwitch } from "@/components/toggle-switch"
import {
  Send,
  Users,
  User,
  Image,
  Video,
  Link2,
  Plus,
  Trash2,
  Eye,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  ChevronDown
} from "lucide-react"
import { Input } from "@/components/ui/input"

interface InlineButton {
  id: string
  text: string
  url: string
}

interface BroadcastHistory {
  id: string
  message: string
  type: "all" | "specific"
  recipients: number
  status: "sent" | "pending" | "failed"
  sentAt: string
  hasMedia: boolean
}

const mockHistory: BroadcastHistory[] = [
  { id: "1", message: "New video uploaded! Check it out now...", type: "all", recipients: 12453, status: "sent", sentAt: "2 hours ago", hasMedia: true },
  { id: "2", message: "Premium subscription offer - 50% off!", type: "all", recipients: 12453, status: "sent", sentAt: "1 day ago", hasMedia: false },
  { id: "3", message: "Exclusive content for premium users", type: "specific", recipients: 1234, status: "sent", sentAt: "2 days ago", hasMedia: true },
  { id: "4", message: "System maintenance notice", type: "all", recipients: 12453, status: "pending", sentAt: "Scheduled", hasMedia: false },
]

const mockUsers = [
  { id: "1", name: "John Doe", username: "@johndoe", avatar: "JD" },
  { id: "2", name: "Jane Smith", username: "@janesmith", avatar: "JS" },
  { id: "3", name: "Mike Wilson", username: "@mikewilson", avatar: "MW" },
  { id: "4", name: "Sarah Connor", username: "@sarahc", avatar: "SC" },
  { id: "5", name: "Alex Kumar", username: "@alexk", avatar: "AK" },
]

export default function BroadcastPage() {
  const [broadcastType, setBroadcastType] = useState<"all" | "specific">("all")
  const [message, setMessage] = useState("")
  const [inlineButtons, setInlineButtons] = useState<InlineButton[]>([])
  const [selectedUsers, setSelectedUsers] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const [mediaType, setMediaType] = useState<"none" | "image" | "video">("none")
  const [mediaUrl, setMediaUrl] = useState("")
  const [enablePreview, setEnablePreview] = useState(true)
  const [scheduleEnabled, setScheduleEnabled] = useState(false)

  const addInlineButton = () => {
    setInlineButtons([...inlineButtons, { id: Date.now().toString(), text: "", url: "" }])
  }

  const removeInlineButton = (id: string) => {
    setInlineButtons(inlineButtons.filter(btn => btn.id !== id))
  }

  const updateInlineButton = (id: string, field: "text" | "url", value: string) => {
    setInlineButtons(inlineButtons.map(btn => 
      btn.id === id ? { ...btn, [field]: value } : btn
    ))
  }

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  const filteredUsers = mockUsers.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.username.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="p-2 space-y-3">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Compose Section */}
        <div className="lg:col-span-2 space-y-3">
          {/* Broadcast Type */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <SettingsCard
              title="Broadcast Type"
              description="Choose who will receive your message"
              icon={<Send className="w-4 h-4 text-primary" />}
            >
              <div className="grid grid-cols-2 gap-2">
                <motion.button
                  onClick={() => setBroadcastType("all")}
                  className={`p-3 rounded-sm border transition-all ${
                    broadcastType === "all"
                      ? "border-primary bg-primary/10 violet-glow-sm"
                      : "border-border/50 hover:border-primary/30"
                  }`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <Users className={`w-5 h-5 mx-auto mb-1.5 ${
                    broadcastType === "all" ? "text-primary" : "text-muted-foreground"
                  }`} />
                  <p className={`text-xs font-medium ${
                    broadcastType === "all" ? "text-foreground" : "text-muted-foreground"
                  }`}>All Users</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">12,453 users</p>
                </motion.button>

                <motion.button
                  onClick={() => setBroadcastType("specific")}
                  className={`p-3 rounded-sm border transition-all ${
                    broadcastType === "specific"
                      ? "border-primary bg-primary/10 violet-glow-sm"
                      : "border-border/50 hover:border-primary/30"
                  }`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <User className={`w-5 h-5 mx-auto mb-1.5 ${
                    broadcastType === "specific" ? "text-primary" : "text-muted-foreground"
                  }`} />
                  <p className={`text-xs font-medium ${
                    broadcastType === "specific" ? "text-foreground" : "text-muted-foreground"
                  }`}>Specific Users</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Select users</p>
                </motion.button>
              </div>

              {/* User Selection */}
              <AnimatePresence>
                {broadcastType === "specific" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 space-y-2"
                  >
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                      <Input
                        placeholder="Search users..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setShowUserDropdown(true)}
                        className="pl-7 h-8 text-xs bg-background border-border/50"
                      />
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    </div>

                    <AnimatePresence>
                      {showUserDropdown && (
                        <motion.div
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="bg-card border border-border/50 rounded-sm max-h-32 overflow-y-auto"
                        >
                          {filteredUsers.map(user => (
                            <button
                              key={user.id}
                              onClick={() => toggleUserSelection(user.id)}
                              className={`w-full flex items-center gap-2 p-2 hover:bg-accent/50 transition-colors ${
                                selectedUsers.includes(user.id) ? "bg-primary/10" : ""
                              }`}
                            >
                              <div className="w-6 h-6 rounded-sm bg-primary/20 flex items-center justify-center">
                                <span className="text-[10px] font-medium text-primary">{user.avatar}</span>
                              </div>
                              <div className="flex-1 text-left">
                                <p className="text-xs font-medium text-foreground">{user.name}</p>
                                <p className="text-[10px] text-muted-foreground">{user.username}</p>
                              </div>
                              {selectedUsers.includes(user.id) && (
                                <CheckCircle className="w-3.5 h-3.5 text-primary" />
                              )}
                            </button>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {selectedUsers.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {selectedUsers.map(userId => {
                          const user = mockUsers.find(u => u.id === userId)
                          return (
                            <span
                              key={userId}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-primary/10 text-primary rounded-sm text-[10px]"
                            >
                              {user?.name}
                              <button onClick={() => toggleUserSelection(userId)}>
                                <XCircle className="w-3 h-3" />
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Message Compose */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <SettingsCard
              title="Message"
              description="Compose your broadcast message"
            >
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message here... You can use HTML formatting like <b>bold</b>, <i>italic</i>, <code>code</code>"
                className="w-full h-28 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
              />
              <div className="flex items-center justify-between mt-2">
                <span className="text-[10px] text-muted-foreground">
                  {message.length} / 4096 characters
                </span>
                <div className="flex gap-1">
                  <span className="px-1.5 py-0.5 text-[10px] bg-muted rounded-sm text-muted-foreground">HTML</span>
                  <span className="px-1.5 py-0.5 text-[10px] bg-muted rounded-sm text-muted-foreground">Markdown</span>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Media Attachment */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <SettingsCard
              title="Media Attachment"
              description="Add image or video to your message"
            >
              <div className="grid grid-cols-3 gap-2 mb-3">
                {[
                  { type: "none", label: "No Media", icon: XCircle },
                  { type: "image", label: "Image", icon: Image },
                  { type: "video", label: "Video", icon: Video },
                ].map(item => (
                  <motion.button
                    key={item.type}
                    onClick={() => setMediaType(item.type as "none" | "image" | "video")}
                    className={`p-2 rounded-sm border transition-all ${
                      mediaType === item.type
                        ? "border-primary bg-primary/10"
                        : "border-border/50 hover:border-primary/30"
                    }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <item.icon className={`w-4 h-4 mx-auto mb-1 ${
                      mediaType === item.type ? "text-primary" : "text-muted-foreground"
                    }`} />
                    <p className={`text-[10px] font-medium ${
                      mediaType === item.type ? "text-foreground" : "text-muted-foreground"
                    }`}>{item.label}</p>
                  </motion.button>
                ))}
              </div>

              <AnimatePresence>
                {mediaType !== "none" && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                  >
                    <Input
                      placeholder={`Enter ${mediaType} URL...`}
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      className="h-8 text-xs bg-background border-border/50"
                    />
                    {mediaUrl && mediaType === "image" && (
                      <div className="mt-2 relative aspect-video rounded-sm overflow-hidden bg-muted">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Image className="w-8 h-8 text-muted-foreground" />
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Inline Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <SettingsCard
              title="Inline Buttons"
              description="Add clickable buttons to your message"
              icon={<Link2 className="w-4 h-4 text-primary" />}
            >
              <div className="space-y-2">
                <AnimatePresence>
                  {inlineButtons.map((btn, index) => (
                    <motion.div
                      key={btn.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex items-center gap-2"
                    >
                      <span className="text-[10px] text-muted-foreground w-4">{index + 1}.</span>
                      <Input
                        placeholder="Button text"
                        value={btn.text}
                        onChange={(e) => updateInlineButton(btn.id, "text", e.target.value)}
                        className="flex-1 h-7 text-xs bg-background border-border/50"
                      />
                      <Input
                        placeholder="https://..."
                        value={btn.url}
                        onChange={(e) => updateInlineButton(btn.id, "url", e.target.value)}
                        className="flex-1 h-7 text-xs bg-background border-border/50"
                      />
                      <button
                        onClick={() => removeInlineButton(btn.id)}
                        className="p-1.5 hover:bg-destructive/10 rounded-sm transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 text-destructive" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>

                <motion.button
                  onClick={addInlineButton}
                  className="w-full flex items-center justify-center gap-1.5 p-2 border border-dashed border-border/50 rounded-sm hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Add Button</span>
                </motion.button>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Options */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <SettingsCard title="Options">
              <SettingsRow
                label="Enable Link Preview"
                description="Show preview for links in message"
              >
                <ToggleSwitch
                  checked={enablePreview}
                  onCheckedChange={setEnablePreview}
                />
              </SettingsRow>
              <SettingsRow
                label="Schedule Broadcast"
                description="Send message at a specific time"
              >
                <ToggleSwitch
                  checked={scheduleEnabled}
                  onCheckedChange={setScheduleEnabled}
                />
              </SettingsRow>
              <AnimatePresence>
                {scheduleEnabled && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-2"
                  >
                    <Input
                      type="datetime-local"
                      className="h-8 text-xs bg-background border-border/50"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </SettingsCard>
          </motion.div>

          {/* Send Button */}
          <motion.div
            className="flex gap-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <GlowButton variant="outline" className="flex-1">
              <Eye className="w-4 h-4" />
              Preview
            </GlowButton>
            <GlowButton className="flex-1">
              <Send className="w-4 h-4" />
              {scheduleEnabled ? "Schedule" : "Send Now"}
            </GlowButton>
          </motion.div>
        </div>

        {/* History Section */}
        <div className="space-y-3">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
          >
            <SettingsCard
              title="Broadcast History"
              description="Recent broadcasts"
              icon={<Clock className="w-4 h-4 text-primary" />}
            >
              <div className="space-y-2">
                {mockHistory.map((item) => (
                  <motion.div
                    key={item.id}
                    className="p-2 bg-background border border-border/50 rounded-sm"
                    whileHover={{ scale: 1.01 }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <p className="text-xs text-foreground line-clamp-2 flex-1">
                        {item.message}
                      </p>
                      <span className={`shrink-0 px-1.5 py-0.5 text-[10px] rounded-sm ${
                        item.status === "sent" 
                          ? "bg-green-500/10 text-green-500"
                          : item.status === "pending"
                          ? "bg-yellow-500/10 text-yellow-500"
                          : "bg-red-500/10 text-red-500"
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-0.5">
                        {item.type === "all" ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
                        {item.recipients.toLocaleString()}
                      </span>
                      {item.hasMedia && (
                        <span className="flex items-center gap-0.5">
                          <Image className="w-3 h-3" />
                          Media
                        </span>
                      )}
                      <span className="ml-auto">{item.sentAt}</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <SettingsCard title="Statistics">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Total Sent", value: "48" },
                  { label: "This Week", value: "7" },
                  { label: "Success Rate", value: "99.2%" },
                  { label: "Avg. Reach", value: "11.2K" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="p-2 bg-background border border-border/50 rounded-sm text-center"
                  >
                    <p className="text-sm font-semibold text-foreground">{stat.value}</p>
                    <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                  </div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
