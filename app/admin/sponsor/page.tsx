"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useState, useEffect } from "react"
import { SettingsCard, SettingsRow } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { ToggleSwitch } from "@/components/toggle-switch"
import { createClient } from "@/lib/supabase/client"
import type { Sponsor } from "@/lib/types/database"
import {
  UserPlus,
  Lock,
  Globe,
  Users,
  MessageSquare,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  ExternalLink,
  Shield,
  Crown,
  Loader2,
  Save
} from "lucide-react"
import { Input } from "@/components/ui/input"

export default function SponsorPage() {
  const [sponsors, setSponsors] = useState<Sponsor[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [forceJoinEnabled, setForceJoinEnabled] = useState(true)
  const [showJoinMessage, setShowJoinMessage] = useState(true)
  
  const [newSponsor, setNewSponsor] = useState({
    name: "",
    url: "",
    type: "channel" as "channel" | "group",
    visibility: "public" as "public" | "private",
    is_required: true,
    join_message: "",
    chat_id: "" as string,
    auto_approve_requests: false,
    greeting_message: "",
  })

  const supabase = createClient()

  useEffect(() => {
    fetchSponsors()
  }, [])

  const fetchSponsors = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("sponsors")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setSponsors(data || [])
    } catch (error) {
      console.error("Error fetching sponsors:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSponsor = async () => {
    if (!newSponsor.name || !newSponsor.url) {
      alert("Please fill in the name and URL")
      return
    }

    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { data, error } = await supabase
        .from("sponsors")
        .insert({
          name: newSponsor.name.trim(),
          url: newSponsor.url.trim(),
          type: newSponsor.type,
          visibility: newSponsor.visibility,
          is_required: newSponsor.is_required,
          join_message: newSponsor.join_message.trim() || null,
          // Private-channel fields
          chat_id: newSponsor.visibility === "private" && newSponsor.chat_id.trim()
            ? parseInt(newSponsor.chat_id.trim(), 10)
            : null,
          auto_approve_requests: newSponsor.visibility === "private"
            ? newSponsor.auto_approve_requests
            : false,
          greeting_message: newSponsor.visibility === "private" && newSponsor.auto_approve_requests && newSponsor.greeting_message.trim()
            ? newSponsor.greeting_message.trim()
            : null,
          is_active: true,
          members_count: 0,
          user_id: user.id,
        })
        .select()
        .single()

      if (error) throw error
      
      setSponsors([data, ...sponsors])
      setNewSponsor({
        name: "",
        url: "",
        type: "channel",
        visibility: "public",
        is_required: true,
        join_message: "",
        chat_id: "",
        auto_approve_requests: false,
        greeting_message: "",
      })
      setShowAddForm(false)
    } catch (error) {
      console.error("Error adding sponsor:", error)
      alert("Error adding sponsor")
    } finally {
      setSaving(false)
    }
  }

  const toggleSponsorActive = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from("sponsors")
        .update({ is_active: !isActive })
        .eq("id", id)

      if (error) throw error
      setSponsors(sponsors.map(s => 
        s.id === id ? { ...s, is_active: !isActive } : s
      ))
    } catch (error) {
      console.error("Error toggling sponsor:", error)
    }
  }

  const deleteSponsor = async (id: string) => {
    if (!confirm("Are you sure you want to delete this sponsor?")) return

    try {
      const { error } = await supabase
        .from("sponsors")
        .delete()
        .eq("id", id)

      if (error) throw error
      setSponsors(sponsors.filter(s => s.id !== id))
    } catch (error) {
      console.error("Error deleting sponsor:", error)
    }
  }

  const activeCount = sponsors.filter(s => s.is_active).length
  const requiredCount = sponsors.filter(s => s.is_required && s.is_active).length
  const totalMembers = sponsors.reduce((acc, s) => acc + s.members_count, 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-2 space-y-3">
      {/* Stats Row */}
      <motion.div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {[
          { label: "Total Sponsors", value: sponsors.length, icon: Users, color: "text-primary" },
          { label: "Active", value: activeCount, icon: CheckCircle, color: "text-green-500" },
          { label: "Required", value: requiredCount, icon: Shield, color: "text-yellow-500" },
          { label: "Total Members", value: totalMembers.toLocaleString(), icon: Crown, color: "text-violet-400" },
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
        {/* Sponsors List */}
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

          {/* Add Sponsor Form */}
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
                        value={newSponsor.name}
                        onChange={(e) => setNewSponsor({ ...newSponsor, name: e.target.value })}
                        className="h-8 text-xs bg-background border-border/50"
                      />
                    </div>

                    {/* URL */}
                    <div>
                      <label className="text-[10px] text-muted-foreground mb-1 block">Telegram URL</label>
                      <Input
                        placeholder="https://t.me/yourchannel or https://t.me/+invitecode"
                        value={newSponsor.url}
                        onChange={(e) => setNewSponsor({ ...newSponsor, url: e.target.value })}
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
                              onClick={() => setNewSponsor({ ...newSponsor, type: item.type as "channel" | "group" })}
                              className={`p-2 rounded-sm border transition-all flex items-center justify-center gap-1 ${
                                newSponsor.type === item.type
                                  ? "border-primary bg-primary/10"
                                  : "border-border/50 hover:border-primary/30"
                              }`}
                              whileTap={{ scale: 0.98 }}
                            >
                              <item.icon className={`w-3 h-3 ${
                                newSponsor.type === item.type ? "text-primary" : "text-muted-foreground"
                              }`} />
                              <span className={`text-[10px] ${
                                newSponsor.type === item.type ? "text-foreground" : "text-muted-foreground"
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
                              onClick={() => setNewSponsor({ ...newSponsor, visibility: item.type as "public" | "private" })}
                              className={`p-2 rounded-sm border transition-all flex items-center justify-center gap-1 ${
                                newSponsor.visibility === item.type
                                  ? "border-primary bg-primary/10"
                                  : "border-border/50 hover:border-primary/30"
                              }`}
                              whileTap={{ scale: 0.98 }}
                            >
                              <item.icon className={`w-3 h-3 ${
                                newSponsor.visibility === item.type ? "text-primary" : "text-muted-foreground"
                              }`} />
                              <span className={`text-[10px] ${
                                newSponsor.visibility === item.type ? "text-foreground" : "text-muted-foreground"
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
                        value={newSponsor.join_message}
                        onChange={(e) => setNewSponsor({ ...newSponsor, join_message: e.target.value })}
                        className="w-full h-16 p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50"
                      />
                    </div>

                    {/* Private channel fields — only shown when visibility = private */}
                    <AnimatePresence initial={false}>
                      {newSponsor.visibility === "private" && (
                        <motion.div
                          key="private-fields"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          className="space-y-3 overflow-hidden"
                        >
                          {/* Divider */}
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-px bg-border/50" />
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Private Channel Settings
                            </span>
                            <div className="flex-1 h-px bg-border/50" />
                          </div>

                          {/* Chat ID */}
                          <div>
                            <label className="text-[10px] text-muted-foreground mb-1 block">
                              Chat ID <span className="text-muted-foreground/50">(forward a message from the channel to @userinfobot to get it)</span>
                            </label>
                            <Input
                              placeholder="-1001234567890"
                              value={newSponsor.chat_id}
                              onChange={(e) => setNewSponsor({ ...newSponsor, chat_id: e.target.value })}
                              className="h-8 text-xs bg-background border-border/50 font-mono"
                            />
                          </div>

                          {/* Auto-approve toggle */}
                          <div className="flex items-center justify-between p-2 bg-background border border-border/50 rounded-sm">
                            <div>
                              <p className="text-xs font-medium text-foreground">Auto-Approve Join Requests</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                Bot will instantly approve every join request for this channel/group
                              </p>
                            </div>
                            <ToggleSwitch
                              checked={newSponsor.auto_approve_requests}
                              onCheckedChange={(v) => setNewSponsor({ ...newSponsor, auto_approve_requests: v })}
                            />
                          </div>

                          {/* Greeting message — only when auto-approve is on */}
                          <AnimatePresence initial={false}>
                            {newSponsor.auto_approve_requests && (
                              <motion.div
                                key="greeting"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <label className="text-[10px] text-muted-foreground mb-1 block">
                                  Greeting Message
                                  <span className="text-muted-foreground/50 ml-1">(sent to user in DM after approval)</span>
                                </label>
                                <textarea
                                  placeholder={"Welcome {name}! You have been approved to join {chat}. Enjoy! "}
                                  value={newSponsor.greeting_message}
                                  onChange={(e) => setNewSponsor({ ...newSponsor, greeting_message: e.target.value })}
                                  rows={3}
                                  className="w-full p-2 bg-background border border-border/50 rounded-sm text-xs text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-1 focus:ring-primary/50 leading-relaxed"
                                />
                                <p className="text-[10px] text-muted-foreground mt-1">
                                  Use <code className="bg-muted px-1 rounded-sm text-[10px]">{"{name}"}</code>,{" "}
                                  <code className="bg-muted px-1 rounded-sm text-[10px]">{"{first_name}"}</code>,{" "}
                                  <code className="bg-muted px-1 rounded-sm text-[10px]">{"{chat}"}</code> as placeholders.
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Required Toggle */}
                    <div className="flex items-center justify-between p-2 bg-background border border-border/50 rounded-sm">
                      <div>
                        <p className="text-xs font-medium text-foreground">Required to Join</p>
                        <p className="text-[10px] text-muted-foreground">User must join this to access content</p>
                      </div>
                      <ToggleSwitch
                        checked={newSponsor.is_required}
                        onCheckedChange={(checked) => setNewSponsor({ ...newSponsor, is_required: checked })}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2">
                      <GlowButton variant="outline" className="flex-1" onClick={() => setShowAddForm(false)}>
                        Cancel
                      </GlowButton>
                      <GlowButton className="flex-1" onClick={handleAddSponsor} disabled={saving}>
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Add Sponsor
                      </GlowButton>
                    </div>
                  </div>
                </SettingsCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Sponsors List */}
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

              {sponsors.length === 0 ? (
                <div className="text-center py-8">
                  <UserPlus className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-xs text-muted-foreground">No sponsors added yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {sponsors.map((sponsor, index) => (
                    <motion.div
                      key={sponsor.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`p-2 bg-background border rounded-sm transition-all ${
                        sponsor.is_active 
                          ? "border-border/50" 
                          : "border-border/30 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {/* Icon */}
                        <div className={`p-1.5 rounded-sm shrink-0 ${
                          sponsor.visibility === "private" ? "bg-yellow-500/10" : "bg-primary/10"
                        }`}>
                          {sponsor.visibility === "private" ? (
                            <Lock className="w-3.5 h-3.5 text-yellow-500" />
                          ) : (
                            <Globe className="w-3.5 h-3.5 text-primary" />
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <p className="text-xs font-medium text-foreground truncate">{sponsor.name}</p>
                            {sponsor.is_required && (
                              <span className="shrink-0 px-1 py-0.5 text-[9px] bg-primary/10 text-primary rounded-sm">Required</span>
                            )}
                            <span className={`shrink-0 px-1 py-0.5 text-[9px] rounded-sm ${
                              sponsor.type === "channel" ? "bg-blue-500/10 text-blue-500" : "bg-green-500/10 text-green-500"
                            }`}>
                              {sponsor.type}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground truncate">{sponsor.url}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                              <Users className="w-3 h-3" />
                              {sponsor.members_count.toLocaleString()}
                            </span>
                            <span className={`text-[10px] flex items-center gap-0.5 ${
                              sponsor.is_active ? "text-green-500" : "text-muted-foreground"
                            }`}>
                              {sponsor.is_active ? (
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
                            checked={sponsor.is_active}
                            onCheckedChange={() => toggleSponsorActive(sponsor.id, sponsor.is_active)}
                            size="sm"
                          />
                          <button
                            onClick={() => window.open(sponsor.url, "_blank")}
                            className="p-1.5 hover:bg-accent rounded-sm transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                          </button>
                          <button
                            onClick={() => deleteSponsor(sponsor.id)}
                            className="p-1.5 hover:bg-destructive/10 rounded-sm transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-destructive" />
                          </button>
                        </div>
                      </div>

                      {/* Join Message Preview */}
                      {sponsor.join_message && (
                        <div className="mt-2 p-1.5 bg-muted/50 rounded-sm">
                          <p className="text-[10px] text-muted-foreground">
                            <MessageSquare className="w-3 h-3 inline mr-1" />
                            {sponsor.join_message}
                          </p>
                        </div>
                      )}

                      {/* Private channel badges */}
                      {sponsor.visibility === "private" && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {sponsor.chat_id && (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 bg-muted rounded-sm text-muted-foreground">
                              ID: {String(sponsor.chat_id)}
                            </span>
                          )}
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-sm flex items-center gap-0.5 ${
                            sponsor.auto_approve_requests
                              ? "bg-green-500/10 text-green-500"
                              : "bg-muted text-muted-foreground"
                          }`}>
                            <UserPlus className="w-3 h-3" />
                            {sponsor.auto_approve_requests ? "Auto-Approve ON" : "Auto-Approve OFF"}
                          </span>
                        </div>
                      )}

                      {/* Greeting message preview */}
                      {sponsor.visibility === "private" && sponsor.auto_approve_requests && sponsor.greeting_message && (
                        <div className="mt-1.5 p-1.5 bg-primary/5 border border-primary/20 rounded-sm">
                          <p className="text-[10px] text-muted-foreground leading-relaxed">
                            <MessageSquare className="w-3 h-3 inline mr-1 text-primary" />
                            <span className="text-primary font-medium">Greeting: </span>
                            {sponsor.greeting_message}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </div>
              )}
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
                  {sponsors.filter(s => s.is_required && s.is_active).slice(0, 3).map((sponsor) => (
                    <div
                      key={sponsor.id}
                      className="flex items-center gap-2 p-1.5 bg-muted/50 rounded-sm"
                    >
                      <div className="w-6 h-6 rounded-sm bg-primary/20 flex items-center justify-center">
                        {sponsor.type === "channel" ? (
                          <Users className="w-3 h-3 text-primary" />
                        ) : (
                          <MessageSquare className="w-3 h-3 text-primary" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-medium text-foreground truncate">{sponsor.name}</p>
                      </div>
                      <span className="text-[9px] text-primary">Join</span>
                    </div>
                  ))}

                  {sponsors.filter(s => s.is_required && s.is_active).length === 0 && (
                    <p className="text-[10px] text-muted-foreground text-center py-2">
                      No required sponsors
                    </p>
                  )}
                </div>

                <div className="mt-3 pt-2 border-t border-border/50">
                  <GlowButton size="sm" className="w-full" disabled>
                    <CheckCircle className="w-3.5 h-3.5" />
                    Verify Membership
                  </GlowButton>
                </div>
              </div>
            </SettingsCard>
          </motion.div>

          {/* Tips */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <SettingsCard title="Tips">
              <div className="space-y-2 text-[10px] text-muted-foreground leading-relaxed">
                <p>- For private channels/groups, use invite links (t.me/+...)</p>
                <p>- Required sponsors must be joined before accessing content</p>
                <p>- Optional sponsors will be suggested but not enforced</p>
                <p>- Use custom join messages to explain why users should join</p>
                <div className="h-px bg-border/50 my-1" />
                <p className="text-foreground font-medium">Private Channel Setup</p>
                <p>1. Add the bot as an <span className="text-foreground">admin</span> of the channel/group</p>
                <p>2. Enable <span className="text-foreground">join requests</span> in the channel settings</p>
                <p>3. Enter the <span className="text-foreground">Chat ID</span> (forward a message to @userinfobot)</p>
                <p>4. Turn on <span className="text-foreground">Auto-Approve</span> so the bot approves requests instantly</p>
                <p>5. Set a <span className="text-foreground">Greeting Message</span> — sent as a DM after approval</p>
                <p>- Placeholders: <code className="bg-muted px-1 rounded-sm">{"{name}"}</code> <code className="bg-muted px-1 rounded-sm">{"{first_name}"}</code> <code className="bg-muted px-1 rounded-sm">{"{chat}"}</code></p>
              </div>
            </SettingsCard>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
