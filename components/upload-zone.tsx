"use client"

import { motion } from "framer-motion"
import { Upload, File, X, CheckCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState } from "react"

interface UploadZoneProps {
  accept?: string
  maxSize?: string
  onFileSelect?: (file: File) => void
  className?: string
  label?: string
  description?: string
}

export function UploadZone({
  accept = "video/*",
  maxSize = "500MB",
  onFileSelect,
  className,
  label = "Upload File",
  description
}: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<{ name: string; size: string } | null>(null)
  const [progress, setProgress] = useState(0)
  const [isUploading, setIsUploading] = useState(false)

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFile(files[0])
    }
  }

  const handleFile = (file: File) => {
    setIsUploading(true)
    setProgress(0)
    
    // Simulate upload progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setIsUploading(false)
          setUploadedFile({
            name: file.name,
            size: formatFileSize(file.size)
          })
          onFileSelect?.(file)
          return 100
        }
        return prev + 10
      })
    }, 200)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes"
    const k = 1024
    const sizes = ["Bytes", "KB", "MB", "GB"]
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
  }

  const removeFile = () => {
    setUploadedFile(null)
    setProgress(0)
  }

  if (uploadedFile) {
    return (
      <motion.div
        className={cn(
          "p-2 rounded-sm border border-primary/30 bg-primary/5",
          className
        )}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-sm bg-primary/10 flex items-center justify-center">
            <CheckCircle className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">{uploadedFile.name}</p>
            <p className="text-[10px] text-muted-foreground">{uploadedFile.size}</p>
          </div>
          <button
            onClick={removeFile}
            className="p-1 hover:bg-destructive/10 rounded-sm transition-colors"
          >
            <X className="w-4 h-4 text-muted-foreground hover:text-destructive" />
          </button>
        </div>
      </motion.div>
    )
  }

  if (isUploading) {
    return (
      <motion.div
        className={cn(
          "p-3 rounded-sm border border-dashed border-primary/50 bg-primary/5",
          className
        )}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        <div className="flex items-center gap-2 mb-2">
          <File className="w-4 h-4 text-primary animate-pulse" />
          <p className="text-xs text-foreground">Uploading...</p>
          <p className="text-xs text-muted-foreground ml-auto">{progress}%</p>
        </div>
        <div className="h-1 bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.2 }}
          />
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      className={cn(
        "p-4 rounded-sm border-2 border-dashed transition-colors cursor-pointer",
        isDragging
          ? "border-primary bg-primary/10"
          : "border-border/50 hover:border-primary/50 bg-card/50",
        className
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.99 }}
    >
      <label className="flex flex-col items-center cursor-pointer">
        <div className="w-10 h-10 rounded-sm bg-primary/10 flex items-center justify-center mb-2">
          <Upload className="w-5 h-5 text-primary" />
        </div>
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="text-[10px] text-muted-foreground mt-0.5">
          {description || `Drag & drop or click to browse • Max ${maxSize}`}
        </p>
        <input
          type="file"
          accept={accept}
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
        />
      </label>
    </motion.div>
  )
}
