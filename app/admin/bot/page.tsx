"use client"

import { motion } from "framer-motion"
import { useState } from "react"
import { SettingsCard, SettingsField } from "@/components/settings-card"
import { GlowButton } from "@/components/glow-button"
import { mockBotSettings } from "@/lib/mock-data"
import {
  Bot,
  Key,
  Link as LinkIcon,
  Globe,
  CheckCircle,
  XCircle,
  RefreshCw,
  Copy,
  ExternalLink,
  Zap,
  Save
} from "lucide-react"

export default function BotSettingsPage() {
  const [settings, setSettings] = useState(mockBotSettings)
  const [isVerifying, setIsVerifying] = useState(false)
  const [copied, setCopied] = useState<string | null>(null)

  const handleVerify = () => {
    setIsVerifying(true)
    setTimeout(() => {
      setIsVerifying(false)
    }, 2000)
  }

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text)
    setCopied(field)
    setTimeout(() => setCopied(null), 2000)
  }

  return (
    <div className="p-2 space-y-3 max-w-2xl mx-auto">
      {/* Connection Status */}
      <motion.div
        className={`p-3 rounded-sm border flex items-center gap-3 ${
          settings.isConnected
            ? "bg-green-500/10 border-green-500/30"
            : "bg-destructive/10 border-destructive/30"
        }`}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className={`w-10 h-10 rounded-sm flex items-center justify-center ${
          settings.isConnected ? "bg-green-500/20" : "bg-destructive/20"
        }`}>
          {settings.isConnected ? (
            <CheckCircle className="w-5 h-5 text-green-500" />
          ) : (
            <XCircle className="w-5 h-5 text-destructive" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground">
            {settings.isConnected ? "Bot Connected" : "Bot Not Connected"}
          </p>
          <p className="text-xs text-muted-foreground">
            {settings.isConnected
              ? `Last ping: ${new Date(settings.lastPing).toLocaleString()}`
              : "Configure your bot settings below"}
          </p>
        </div>
        <GlowButton
          variant="outline"
          size="sm"
          onClick={handleVerify}
          disabled={isVerifying}
        >
          {isVerifying ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          Verify
        </GlowButton>
      </motion.div>

      {/* Bot Token */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <SettingsCard
          title="Bot Credentials"
          description="Configure your Telegram bot credentials"
          icon={<Key className="w-4 h-4 text-primary" />}
        >
          <SettingsField label="Bot Token">
            <div className="relative">
              <input
                type="password"
                value={settings.botToken}
                onChange={(e) => setSettings({ ...settings, botToken: e.target.value })}
                placeholder="Enter your bot token"
                className="w-full h-8 pl-3 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground font-mono"
              />
              <button
                onClick={() => copyToClipboard(settings.botToken, "token")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <Copy className={`w-3.5 h-3.5 ${copied === "token" ? "text-green-500" : "text-muted-foreground"}`} />
              </button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              Get this from <a href="#" className="text-primary hover:underline">@BotFather</a>
            </p>
          </SettingsField>

          <SettingsField label="Bot Username">
            <div className="relative">
              <Bot className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={settings.botUsername}
                onChange={(e) => setSettings({ ...settings, botUsername: e.target.value })}
                placeholder="@YourBotUsername"
                className="w-full h-8 pl-8 pr-3 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      {/* Webhook Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <SettingsCard
          title="Webhook Configuration"
          description="Set up webhook URL for receiving updates"
          icon={<Globe className="w-4 h-4 text-primary" />}
        >
          <SettingsField label="Webhook URL">
            <div className="relative">
              <LinkIcon className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={settings.webhookUrl}
                onChange={(e) => setSettings({ ...settings, webhookUrl: e.target.value })}
                placeholder="https://your-domain.com/webhook"
                className="w-full h-8 pl-8 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
              <button
                onClick={() => copyToClipboard(settings.webhookUrl, "webhook")}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <Copy className={`w-3.5 h-3.5 ${copied === "webhook" ? "text-green-500" : "text-muted-foreground"}`} />
              </button>
            </div>
          </SettingsField>

          <SettingsField label="Mini App URL">
            <div className="relative">
              <Zap className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="url"
                value={settings.miniAppUrl}
                onChange={(e) => setSettings({ ...settings, miniAppUrl: e.target.value })}
                placeholder="https://t.me/YourBot/app"
                className="w-full h-8 pl-8 pr-10 text-xs bg-background border border-border/50 rounded-sm focus:outline-none focus:border-primary/50 text-foreground placeholder:text-muted-foreground"
              />
              <a
                href={settings.miniAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-accent rounded-sm transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
              </a>
            </div>
          </SettingsField>
        </SettingsCard>
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <SettingsCard
          title="Quick Actions"
          description="Common bot management actions"
        >
          <div className="grid grid-cols-2 gap-2">
            <GlowButton variant="outline" className="justify-start">
              <Bot className="w-4 h-4" />
              Connect Bot
            </GlowButton>
            <GlowButton variant="outline" className="justify-start">
              <RefreshCw className="w-4 h-4" />
              Set Webhook
            </GlowButton>
            <GlowButton variant="outline" className="justify-start">
              <LinkIcon className="w-4 h-4" />
              Generate Link
            </GlowButton>
            <GlowButton variant="outline" className="justify-start">
              <CheckCircle className="w-4 h-4" />
              Test Connection
            </GlowButton>
          </div>
        </SettingsCard>
      </motion.div>

      {/* Save Button */}
      <motion.div
        className="flex justify-end pt-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        <GlowButton>
          <Save className="w-4 h-4" />
          Save Settings
        </GlowButton>
      </motion.div>
    </div>
  )
}
