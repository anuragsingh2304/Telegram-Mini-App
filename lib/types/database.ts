export interface Channel {
  id: string
  name: string
  description: string | null
  avatar_url: string | null
  banner_url: string | null
  subscribers: number
  total_views: number
  total_videos: number
  is_verified: boolean
  created_at: string
  updated_at: string
  user_id: string
}

export interface Video {
  id: string
  title: string
  description: string | null
  thumbnail_url: string | null
  video_url: string | null
  duration: string
  views: number
  likes: number
  status: 'draft' | 'published' | 'unlisted' | 'processing'
  channel_id: string | null
  tags: string[]
  created_at: string
  updated_at: string
  user_id: string
  channel?: Channel
}

export interface Broadcast {
  id: string
  message: string
  media_type: 'none' | 'image' | 'video' | null
  media_url: string | null
  buttons: BroadcastButton[]
  target_type: 'all' | 'specific'
  target_users: string[]
  status: 'draft' | 'sent' | 'scheduled' | 'failed'
  recurring: 'none' | 'daily' | 'weekly' | 'monthly'
  sent_count: number
  failed_count: number
  scheduled_at: string | null
  scheduled_delete_at: string | null
  sent_at: string | null
  created_at: string
  user_id: string
}

export interface BroadcastButton {
  id: string
  text: string
  url: string
}

export interface Sponsor {
  id: string
  name: string
  url: string
  type: 'channel' | 'group'
  visibility: 'public' | 'private'
  is_required: boolean
  is_active: boolean
  join_message: string | null
  members_count: number
  created_at: string
  updated_at: string
  user_id: string
  // Private channel fields
  chat_id: number | null
  auto_approve_requests: boolean
  greeting_message: string | null
}

export interface AppSettings {
  id: string
  welcome_message: string
  daily_limit: number
  limit_message: string
  premium_plans: PremiumPlan[]
  created_at: string
  updated_at: string
  user_id: string
}

export interface PremiumPlan {
  duration: number
  price: number
  label: string
}

export interface AdsSettings {
  id: string
  provider: string
  is_enabled: boolean
  is_rewarded: boolean
  is_interstitial: boolean
  publisher_id: string | null
  zone_id: string | null
  script_url: string | null
  created_at: string
  updated_at: string
  user_id: string
}

export interface BotSettings {
  id: string
  bot_token: string | null
  bot_username: string | null
  webhook_url: string | null
  mini_app_url: string | null
  is_connected: boolean
  created_at: string
  updated_at: string
  user_id: string
}

export interface ThemeSettings {
  id: string
  theme_mode: 'light' | 'dark' | 'system'
  color_name: string
  color_hue: number
  saturation: number
  lightness: number
  use_custom_color: boolean
  custom_hue: number
  enable_animations: boolean
  enable_glow: boolean
  enable_blur: boolean
  ui_density: 'compact' | 'comfortable' | 'spacious'
  created_at: string
  updated_at: string
  user_id: string
}

export interface Notification {
  id: string
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error' | 'video' | 'revenue' | 'user'
  is_read: boolean
  created_at: string
  user_id: string
}
