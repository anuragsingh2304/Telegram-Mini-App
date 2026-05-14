export const mockVideos = [
  {
    id: "1",
    title: "How to Build a Modern Web App in 2024",
    thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=640&h=360&fit=crop",
    duration: "12:34",
    views: 125000,
    uploadDate: "2024-01-15",
    channelId: "1",
    channelName: "Tech Masters",
    channelAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop",
    description: "Learn the latest techniques for building modern web applications with React, Next.js, and TypeScript. This comprehensive tutorial covers everything from setup to deployment.",
    likes: 8500,
    status: "published" as const,
    tags: ["web development", "react", "nextjs"]
  },
  {
    id: "2",
    title: "Ultimate Guide to TypeScript Generics",
    thumbnail: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=640&h=360&fit=crop",
    duration: "18:45",
    views: 89000,
    uploadDate: "2024-01-12",
    channelId: "1",
    channelName: "Tech Masters",
    channelAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop",
    description: "Master TypeScript generics with practical examples and real-world use cases.",
    likes: 6200,
    status: "published" as const,
    tags: ["typescript", "programming", "tutorial"]
  },
  {
    id: "3",
    title: "Building Real-Time Apps with WebSockets",
    thumbnail: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=640&h=360&fit=crop",
    duration: "22:10",
    views: 67000,
    uploadDate: "2024-01-10",
    channelId: "2",
    channelName: "Code Academy",
    channelAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop",
    description: "Create real-time applications using WebSocket technology for instant communication.",
    likes: 4800,
    status: "published" as const,
    tags: ["websockets", "real-time", "nodejs"]
  },
  {
    id: "4",
    title: "Advanced CSS Animations Tutorial",
    thumbnail: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=640&h=360&fit=crop",
    duration: "15:22",
    views: 156000,
    uploadDate: "2024-01-08",
    channelId: "3",
    channelName: "Design Pro",
    channelAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop",
    description: "Create stunning CSS animations that will make your websites stand out.",
    likes: 12000,
    status: "published" as const,
    tags: ["css", "animations", "design"]
  },
  {
    id: "5",
    title: "React Server Components Explained",
    thumbnail: "https://images.unsplash.com/photo-1551650975-87deedd944c3?w=640&h=360&fit=crop",
    duration: "28:15",
    views: 234000,
    uploadDate: "2024-01-05",
    channelId: "1",
    channelName: "Tech Masters",
    channelAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop",
    description: "Deep dive into React Server Components and how they change the way we build apps.",
    likes: 18500,
    status: "published" as const,
    tags: ["react", "server components", "nextjs"]
  },
  {
    id: "6",
    title: "Mobile-First Design Principles",
    thumbnail: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=640&h=360&fit=crop",
    duration: "14:08",
    views: 45000,
    uploadDate: "2024-01-03",
    channelId: "3",
    channelName: "Design Pro",
    channelAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop",
    description: "Learn how to design beautiful mobile-first responsive websites.",
    likes: 3200,
    status: "draft" as const,
    tags: ["design", "mobile", "responsive"]
  },
  {
    id: "7",
    title: "Building APIs with Node.js and Express",
    thumbnail: "https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=640&h=360&fit=crop",
    duration: "35:42",
    views: 178000,
    uploadDate: "2024-01-01",
    channelId: "2",
    channelName: "Code Academy",
    channelAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop",
    description: "Complete guide to building RESTful APIs with Node.js and Express framework.",
    likes: 14200,
    status: "published" as const,
    tags: ["nodejs", "express", "api"]
  },
  {
    id: "8",
    title: "Tailwind CSS Tips and Tricks",
    thumbnail: "https://images.unsplash.com/photo-1618477388954-7852f32655ec?w=640&h=360&fit=crop",
    duration: "19:30",
    views: 92000,
    uploadDate: "2023-12-28",
    channelId: "3",
    channelName: "Design Pro",
    channelAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop",
    description: "Advanced Tailwind CSS techniques to speed up your workflow.",
    likes: 7600,
    status: "published" as const,
    tags: ["tailwindcss", "css", "tips"]
  }
]

export const mockChannels = [
  {
    id: "1",
    name: "Tech Masters",
    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop",
    banner: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&h=300&fit=crop",
    subscribers: 1250000,
    videos: 245,
    description: "Your go-to channel for cutting-edge web development tutorials and tech insights. We cover React, Next.js, TypeScript, and modern development practices.",
    joinDate: "2020-03-15",
    totalViews: 45000000
  },
  {
    id: "2",
    name: "Code Academy",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop",
    banner: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&h=300&fit=crop",
    subscribers: 890000,
    videos: 189,
    description: "Learn programming from scratch with our comprehensive tutorials. From basics to advanced topics, we have got you covered.",
    joinDate: "2019-08-22",
    totalViews: 32000000
  },
  {
    id: "3",
    name: "Design Pro",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=80&h=80&fit=crop",
    banner: "https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=1200&h=300&fit=crop",
    subscribers: 567000,
    videos: 156,
    description: "UI/UX design tutorials, tips, and inspiration. Create beautiful and functional designs.",
    joinDate: "2021-01-10",
    totalViews: 18000000
  }
]

export const mockAnalytics = {
  totalViews: 2450000,
  totalVideos: 590,
  totalRevenue: 12450.50,
  adImpressions: 890000,
  watchTime: 145000,
  subscribers: 2707000,
  
  viewsData: [
    { date: "Jan 1", views: 45000, revenue: 280 },
    { date: "Jan 2", views: 52000, revenue: 320 },
    { date: "Jan 3", views: 48000, revenue: 295 },
    { date: "Jan 4", views: 61000, revenue: 380 },
    { date: "Jan 5", views: 55000, revenue: 340 },
    { date: "Jan 6", views: 67000, revenue: 420 },
    { date: "Jan 7", views: 72000, revenue: 450 },
    { date: "Jan 8", views: 58000, revenue: 360 },
    { date: "Jan 9", views: 63000, revenue: 390 },
    { date: "Jan 10", views: 71000, revenue: 440 },
    { date: "Jan 11", views: 68000, revenue: 425 },
    { date: "Jan 12", views: 75000, revenue: 470 },
    { date: "Jan 13", views: 82000, revenue: 510 },
    { date: "Jan 14", views: 79000, revenue: 490 },
  ],
  
  deviceStats: [
    { device: "Mobile", value: 65, color: "hsl(var(--chart-1))" },
    { device: "Desktop", value: 25, color: "hsl(var(--chart-2))" },
    { device: "Tablet", value: 10, color: "hsl(var(--chart-3))" },
  ],
  
  trafficSources: [
    { source: "Direct", visits: 45000 },
    { source: "Telegram", visits: 82000 },
    { source: "Search", visits: 23000 },
    { source: "Social", visits: 15000 },
    { source: "Referral", visits: 8000 },
  ],
  
  topVideos: [
    { id: "5", title: "React Server Components", views: 234000, revenue: 1450 },
    { id: "4", title: "CSS Animations Tutorial", views: 156000, revenue: 980 },
    { id: "7", title: "Node.js APIs Guide", views: 178000, revenue: 1120 },
    { id: "1", title: "Modern Web App 2024", views: 125000, revenue: 780 },
    { id: "8", title: "Tailwind CSS Tips", views: 92000, revenue: 580 },
  ],
  
  recentActivity: [
    { type: "upload", message: "New video uploaded: React Tips", time: "2 hours ago" },
    { type: "milestone", message: "Channel reached 1M subscribers", time: "5 hours ago" },
    { type: "revenue", message: "Payment processed: $1,250", time: "1 day ago" },
    { type: "comment", message: "50 new comments on latest video", time: "1 day ago" },
    { type: "like", message: "Video reached 10K likes", time: "2 days ago" },
  ]
}

export const mockAdsProviders = [
  {
    id: "adsgram",
    name: "AdsGram",
    logo: "📊",
    enabled: true,
    rewarded: true,
    interstitial: false,
    publisherId: "pub-123456789",
    zoneId: "zone-987654321",
    scriptUrl: "https://adsgram.ai/sdk.js",
    status: "active" as const
  },
  {
    id: "onclicka",
    name: "OnClickA",
    logo: "🎯",
    enabled: true,
    rewarded: true,
    interstitial: true,
    publisherId: "oc-456789123",
    zoneId: "zone-123456789",
    scriptUrl: "https://onclicka.com/sdk.js",
    status: "active" as const
  },
  {
    id: "monetag",
    name: "Monetag",
    logo: "💰",
    enabled: false,
    rewarded: false,
    interstitial: false,
    publisherId: "",
    zoneId: "",
    scriptUrl: "https://monetag.com/sdk.js",
    status: "inactive" as const
  },
  {
    id: "richads",
    name: "RichAds",
    logo: "💎",
    enabled: false,
    rewarded: true,
    interstitial: false,
    publisherId: "",
    zoneId: "",
    scriptUrl: "https://richads.com/sdk.js",
    status: "inactive" as const
  }
]

export const mockBotSettings = {
  botToken: "7123456789:AAH...",
  botUsername: "@TeleStreamBot",
  webhookUrl: "https://api.telestream.app/webhook",
  miniAppUrl: "https://t.me/TeleStreamBot/app",
  isConnected: true,
  lastPing: "2024-01-15T10:30:00Z"
}

export const mockThemeSettings = {
  mode: "dark" as const,
  violetIntensity: 75,
  uiDensity: "compact" as const,
  animationsEnabled: true,
  glowEffects: true
}

export function formatViews(views: number): string {
  if (views >= 1000000) {
    return `${(views / 1000000).toFixed(1)}M`
  }
  if (views >= 1000) {
    return `${(views / 1000).toFixed(1)}K`
  }
  return views.toString()
}

export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffTime = Math.abs(now.getTime() - date.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  if (diffDays === 1) return "Yesterday"
  if (diffDays < 7) return `${diffDays} days ago`
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`
  return `${Math.floor(diffDays / 365)} years ago`
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
