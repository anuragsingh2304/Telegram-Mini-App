"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"

interface ToggleSwitchProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  size?: "sm" | "md"
  className?: string
}

export function ToggleSwitch({
  checked,
  onCheckedChange,
  disabled = false,
  size = "md",
  className
}: ToggleSwitchProps) {
  const sizes = {
    sm: {
      track: "w-7 h-4",
      thumb: "w-3 h-3",
      translate: checked ? "translateX(12px)" : "translateX(2px)"
    },
    md: {
      track: "w-9 h-5",
      thumb: "w-4 h-4",
      translate: checked ? "translateX(16px)" : "translateX(2px)"
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex items-center rounded-full transition-colors duration-200",
        sizes[size].track,
        checked ? "bg-primary" : "bg-muted",
        disabled && "opacity-50 cursor-not-allowed",
        !disabled && "cursor-pointer",
        checked && "violet-glow-sm",
        className
      )}
    >
      <motion.span
        className={cn(
          "rounded-full bg-white shadow-sm",
          sizes[size].thumb
        )}
        animate={{
          x: checked ? (size === "sm" ? 12 : 16) : 2
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
      />
    </button>
  )
}
