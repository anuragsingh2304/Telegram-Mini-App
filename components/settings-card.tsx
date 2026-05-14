"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface SettingsCardProps {
  title: string
  description?: string
  icon?: React.ReactNode
  children: React.ReactNode
  className?: string
}

export function SettingsCard({
  title,
  description,
  icon,
  children,
  className
}: SettingsCardProps) {
  return (
    <motion.div
      className={cn(
        "p-2 rounded-sm bg-card border border-border/50 hover:border-primary/20 transition-colors",
        className
      )}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <div className="flex items-start gap-2 mb-2">
        {icon && (
          <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center flex-shrink-0">
            {icon}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
      </div>
      <div className="space-y-2">
        {children}
      </div>
    </motion.div>
  )
}

interface SettingsFieldProps {
  label: string
  children: React.ReactNode
  className?: string
}

export function SettingsField({ label, children, className }: SettingsFieldProps) {
  return (
    <div className={cn("space-y-1", className)}>
      <label className="text-xs text-muted-foreground">{label}</label>
      {children}
    </div>
  )
}

interface SettingsRowProps {
  label: string
  description?: string
  children: React.ReactNode
  className?: string
}

export function SettingsRow({ label, description, children, className }: SettingsRowProps) {
  return (
    <div className={cn("flex items-center justify-between py-1.5 border-b border-border/30 last:border-0", className)}>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-foreground">{label}</p>
        {description && (
          <p className="text-[10px] text-muted-foreground">{description}</p>
        )}
      </div>
      <div className="flex-shrink-0 ml-2">
        {children}
      </div>
    </div>
  )
}
