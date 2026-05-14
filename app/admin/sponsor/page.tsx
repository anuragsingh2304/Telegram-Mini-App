"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { ToggleSwitch } from "@/components/toggle-switch"
import {
  UserPlus,
  Link2,
  Lock,
  Globe,
  Users,
  MessageSquare,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  XCircle,
  Eye,
  Save,
  ExternalLink,
  Shield,
  Crown
} from "lucide-react"
import { Input } from "@/components/ui/input"

interface SponsorChannel {
  id: string
  name: string
  url: string
  type: "channel" | "group"
  visibility: "public" | "private"
  isRequired: boolean
  isActive: boolean
  members: number
  joinMessage: string
}

const mockChannels: SponsorChannel[] = [
  {
    id: "1",
    name: "Main Channel",
    url: "https://t.me/mainchannel",
    type: "channel",
    visibility: "public",
    isRequired: true,
    isActive: true,
    members: 15420,
    joinMessage: "Join our main channel to continue"
  },
  {
    id: "2",
    name: "Premium Group",
    url: "https://t.me/+abc123xyz",
    type: "group",
    visibility: "private",
    isRequired: true,
    isActive: true,
    members: 2340,
    joinMessage: "Join our premium group for exclusive content"
  },
  {
    id: "3",
    name: "Updates Channel",
    url: "https://t.me/updates",
    type: "channel",
    visibility: "public",
    isRequired: false,
    isActive: false,
    members: 8900,
    joinMessage: "Stay updated with latest news"
  },
]

export default function SponsorPage() {
  const [channels, setChannels] = useState(mockChannels)
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [forceJoinEnabled, setForceJoinEnabled] = useState(true)
  const [showJoinMessage, setShowJoinMessage] = useState(true)
  
  const [newChannel, setNewChannel] = useState({
    name: "",
    url: "",
    type: "channel" as "channel" | "group",
    visibility: "public" as "public" | "private",
    isRequired: true,
    joinMessage: ""
  })

  const handleAddChannel = () => {
    if (newChannel.name && newChannel.url) {
      setChannels([
        ...channels,
        {
          ...newChannel,
          id: Date.now().toString(),
          isActive: true,
          members: 0
        }
      ])
      setNewChannel({
        name: "",
        url: "",
        type: "channel",
        visibility: "public",
        isRequired: true,
        joinMessage: ""
      })
      setShowAddForm(false)
    }
  }

  const toggleChannelActive = (id: string) => {
    setChannels(channels.map(ch => 
      ch.id === id ? { ...ch, isActive: !ch.isActive } : ch
    ))
  }

  const deleteChannel = (id: string) => {
    setChannels(channels.filter(ch => ch.id !== id))
  }

  const activeCount = channels.filter(ch => ch.isActive).length
  const requiredCount = channels.filter(ch => ch.isRequired && ch.isActive).length

  return (
    <div className="p-2 space-y-3">
      {/* Stats Row */}
      <motion.div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {[
          { label: "Total Sponsors", value: channels.length, icon: Users, color: "text-primary" },
          { label: "Active", value: activeCount, icon: CheckCircle, color: "text-green-500" },
          { label: "Required", value: requiredCount, icon: Shield, color: "text-yellow-500" },
          { label: "Total Members", value: "26.6K", icon: Crown, color: "text-violet-400" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="p-2 bg-card border border-border/50 rounded-sm violet-glow-sm"
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-sm">
                <stat.icon className={`w-3.5 h-3.5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{stat.value}</p>
                <p className="text-[10px] text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Channels List */}
        <div className="lg:col-span-2 space-y-3">
          {/* Global Settings */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <SettingsCard
              title="Force Join Settings"
              description="Configure how force join works"
              icon={<Shield className="w-4 h-4 text-primary" />}
            >
              <SettingsRow
                label="Enable Force Join"
                description="Users must join required channels to access content"
              >
                <ToggleSwitch
                  checked={forceJoinEnabled}
                  onCheckedChange={setForceJoinEnabled}
                />
              </SettingsRow>
              <SettingsRow
                label="Show Join Message"
                description="Display custom message when asking users to join"
              >
                <ToggleSwitch
                  checked={showJoinMessage}
                  onCheckedChange={setShowJoinMessage}
                />
              </SettingsRow>
            </SettingsCard>
          </motion.div>

          {/* Add Channel Form */}
          <AnimatePresence>
            {showAddForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <SettingsCard
                  title="Add New Sponsor"
                  description="Add a channel or group for force join"
                  icon={<Plus className="w-4 h-4 text-primary" />}
                >
                  <div className="space-y-3">
                    {/* Name */}
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Channel/Group Name</label>
                      <Input
                        placeholder="e.g., Main Channel"
                        value={newChannel.name}
                        onChange={(e) => setNewChannel({ ...newChannel, name: e.target.value })}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </div>

                    {/* URL */}
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Telegram URL</label>
                      <Input
                        placeholder="https://t.me/yourchannel or https://t.me/+invitecode"
                        value={newChannel.url}
                        onChange={(e) => setNewChannel({ ...newChannel, url: e.target.value })}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </div>

                    {/* Type & Visibility */}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-muted-foreground mb-1 block">Type</label>
                        <div className="grid grid-cols-2 gap-1">
                          {[
                            { type: "channel", label: "Channel", icon: Users },
                            { type: "group", label: "Group", icon: MessageSquare },
                          ].map(item => (
                            <motion.button
                              key={item.type}
                              onClick={() => setNewChannel({ ...newChannel, type: item.type as "channel" | "group" })}
                              className={`p-2 rounded-sm border transition-all flex items-center justify-center gap-1 ${
                                newChannel.type === item.type
                                  ? "border-primary bg-primary/10"
                                  : "border-border/50 hover:border-primary/30"
                              }`}
                              whileTap={{ scale: 0.98 }}
                            >
                              <item.icon className={`w-3 h-3 ${
                                newChannel.type === item.type ? "text-primary" : "text-muted-foreground"
                              }`} />
                              <span className={`text-[10px] ${
                                newChannel.type === item.type ? "text-foreground" : "text-muted-foreground"
                              }`}>{item.label}</span>
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] text-muted-foreground mb-1 block">Visibility</label>
                        <div className="grid grid-cols-2 gap-1">
                          {[
                            { type: "public", label: "Public", icon: Globe },
                            { type: "private", label: "Private", icon: Lock },
                          ].map(item => (
                            <motion.button
                              key={item.type}
                              onClick={() => setNewChannel({ ...newChannel, visibility: item.type as "public" | "private" })}
                              className={`p-2 rounded-sm border transition-all flex items-center justify-center gap-1 ${
                                newChannel.visibility === item.type
                                  ? "border-primary bg-primary/10"
                                  : "border-border/50 hover:border-primary/30"
                              }`}
                              whileTap={{ scale: 0.98 }}
                            >
                              <item.icon className={`w-3 h-3 ${
                                newChannel.visibility === item.type ? "text-primary" : "text-muted-foreground"
                              }`} />
                              <span className={`text-[10px] ${
                                newChannel.visibility === item.type ? "text-foreground" : "text-muted-foreground"
                              }`}>{item.label}</span>
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Join Message */}
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Custom Join Message</label>
                      <textarea
                        placeholder="Enter the message shown to users when they need to join..."
                        value={newChannel.joinMessage}
                        onChange={(e) => setNewChannel({ ...newChannel, joinMessage: e.target.value })}
                        className="w-full h-16 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                      />
                    </div>

                    {/* Required Toggle */}
                    <div className="flex items-center justify-between p-2 bg-background border border-border/50 rounded-sm">
                      <div>
                        <p className="text-xs font-medium text-foreground">Required to Join</p>
                        <p className="text-[10px] text-muted-foreground">User must join this to access content</p>
                      </div>
                      <ToggleSwitch
                        checked={newChannel.isRequired}
                        onCheckedChange={(checked) => setNewChannel({ ...newChannel, isRequired: checked })}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <GlowButton variant="outline" className="flex-1" onClick={() => setShowAddForm(false)}>
                        Cancel
                      </GlowButton>
                      <GlowButton className="flex-1" onClick={handleAddChannel}>
                        <Plus className="w-4 h-4" />
                        Add Sponsor
                      </GlowButton>
                    </div>
                  </div>
                </SettingsCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Channels List */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <SettingsCard
              title="Sponsor Channels"
              description="Manage your force join channels and groups"
              icon={<UserPlus className="w-4 h-4 text-primary" />}
            >
              {!showAddForm && (
                <motion.button
                  onClick={() => setShowAddForm(true)}
                  className="w-full flex items-center justify-center gap-1.5 p-2 mb-3 border border-dashed border-border/50 rounded-sm hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <Plus className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">Add New Sponsor</span>
                </motion.button>
              )}

              <div className="space-y-2">
                {channels.map((channel, index) => (
                  <motion.div
                    key={channel.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className={`p-2 bg-background border rounded-sm transition-all ${
                      channel.isActive 
                        ? "border-border/50" 
                        : "border-border/30 opacity-60"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {/* Icon */}
                      <div className={`p-1.5 rounded-sm shrink-0 ${
                        channel.visibility === "private" ? "bg-yellow-500/10" : "bg-primary/10"
                      }`}>
                        {channel.visibility === "private" ? (
                          <Lock className="w-3.5 h-3.5 text-yellow-500" />
                        ) : (
                          <Globe className="w-3.5 h-3.5 text-primary" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <p className="text-xs font-medium text-foreground truncate">{channel.name}</p>
                          {channel.isRequired && (
                            <span className="shrink-0 px-1 py-0.5 text-[9px] bg-primary/10 text-primary rounded-sm">Required</span>
                          )}
                          <span className={`shrink-0 px-1 py-0.5 text-[9px] rounded-sm ${
                            channel.type === "channel" ? "bg-blue-500/10 text-blue-500" : "bg-green-500/10 text-green-500"
                          }`}>
                            {channel.type}
                          </span>
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">{channel.url}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            <Users className="w-3 h-3" />
                            {channel.members.toLocaleString()}
                          </span>
                          <span className={`text-[10px] flex items-center gap-0.5 ${
                            channel.isActive ? "text-green-500" : "text-muted-foreground"
                          }`}>
                            {channel.isActive ? (
                              <><CheckCircle className="w-3 h-3" /> Active</>
                            ) : (
                              <><XCircle className="w-3 h-3" /> Inactive</>
                            )}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <ToggleSwitch
                          checked={channel.isActive}
                          onCheckedChange={() => toggleChannelActive(channel.id)}
                          size="sm"
                        />
                        <button
                          onClick={() => setEditingId(channel.id)}
                          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => window.open(channel.url, "_blank")}
                          className="p-1.5 hover:bg-accent rounded-sm transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => deleteChannel(channel.id)}
                          className="p-1.5 hover:bg-destructive/10 rounded-sm transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-destructive" />
                        </button>
                      </div>
                    </div>

                    {/* Join Message Preview */}
                    {channel.joinMessage && (
                      <div className="mt-2 p-1.5 bg-muted/50 rounded-sm">
                        <p className="text-[10px] text-muted-foreground">
                          <MessageSquare className="w-3 h-3 inline mr-1" />
                          {channel.joinMessage}
                        </p>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </SettingsCard>
          </motion.div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-3">
          {/* Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <SettingsCard
              title="Force Join Preview"
              description="How users will see the join prompt"
              icon={<Eye className="w-4 h-4 text-primary" />}
            >
              <div className="p-3 bg-background border border-border/50 rounded-sm">
                <div className="text-center mb-3">
                  <div className="w-12 h-12 mx-auto mb-2 rounded-sm bg-primary/10 flex items-center justify-center">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <p className="text-sm font-medium text-foreground">Join Required Channels</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Please join the following channels to continue
                  </p>
                </div>

                <div className="space-y-1.5">
                  {channels.filter(ch => ch.isRequired && ch.isActive).map(channel => (
                    <div
                      key={channel.id}
                      className="flex items-center justify-between p-1.5 bg-muted/50 rounded-sm"
                    >
                      <div className="flex items-center gap-1.5">
                        {channel.visibility === "private" ? (
                          <Lock className="w-3 h-3 text-yellow-500" />
                        ) : (
                          <Globe className="w-3 h-3 text-primary" />
                        )}
                        <span className="text-[10px] font-medium text-foreground">{channel.name}</span>
                      </div>
                      <button className="px-2 py-0.5 text-[9px] bg-primary text-primary-foreground rounded-sm">
                        Join
                      </button>
                    </div>
                  ))}
                </div>

                <button className="w-full mt-3 py-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                  Check Membership
                </button>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Default Messages */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <SettingsCard
              title="Default Messages"
              description="Set default messages for force join"
            >
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">Welcome Message</label>
                  <textarea
                    placeholder="Message shown when user needs to join..."
                    defaultValue="Please join our channels to access exclusive content and stay updated!"
                    className="w-full h-16 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">Success Message</label>
                  <textarea
                    placeholder="Message shown after successful verification..."
                    defaultValue="Thank you for joining! You now have full access to all content."
                    className="w-full h-16 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-muted-foreground mb-1 block">Error Message</label>
                  <textarea
                    placeholder="Message shown if user hasn't joined..."
                    defaultValue="You haven't joined all required channels. Please join and try again."
                    className="w-full h-16 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                  />
                </div>
              </div>

              <GlowButton className="w-full mt-3" size="sm">
                <Save className="w-3.5 h-3.5" />
                Save Messages
              </GlowButton>
            </SettingsCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
