// Minimal Telegram Web App type declarations
// Full reference: https://core.telegram.org/bots/webapps

interface TelegramWebAppUser {
  id: number
  is_bot?: boolean
  first_name: string
  last_name?: string
  username?: string
  language_code?: string
  is_premium?: boolean
}

interface TelegramWebAppInitData {
  start_param?: string
  user?: TelegramWebAppUser
  auth_date?: number
  hash?: string
}

interface TelegramWebApp {
  ready: () => void
  expand: () => void
  close: () => void
  initData: string
  initDataUnsafe: TelegramWebAppInitData
  colorScheme: "light" | "dark"
  themeParams: {
    bg_color?: string
    text_color?: string
    hint_color?: string
    link_color?: string
    button_color?: string
    button_text_color?: string
    secondary_bg_color?: string
  }
  isExpanded: boolean
  viewportHeight: number
  viewportStableHeight: number
  MainButton: {
    text: string
    show: () => void
    hide: () => void
    enable: () => void
    disable: () => void
    onClick: (fn: () => void) => void
  }
}

interface Window {
  Telegram?: {
    WebApp?: TelegramWebApp
  }
}
