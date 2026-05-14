"use client"

import { motion } from "framer-motion"
import { AlertTriangle } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function AuthErrorPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-2">
      <motion.div
        className="w-full max-w-sm text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Error Icon */}
        <motion.div
          className="w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-4"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <AlertTriangle className="w-8 h-8 text-destructive" />
        </motion.div>

        {/* Title */}
        <h1 className="text-xl font-semibold text-foreground mb-2">Authentication Error</h1>
        <p className="text-sm text-muted-foreground mb-6">
          Something went wrong during authentication. Please try again.
        </p>

        {/* Back to Login */}
        <Link href="/auth/login">
          <Button className="w-full h-9 text-sm rounded-sm bg-primary hover:bg-primary/90">
            Back to Login
          </Button>
        </Link>

        {/* Help */}
        <p className="text-[10px] text-muted-foreground mt-4">
          If this problem persists, please contact support.
        </p>
      </motion.div>
    </div>
  )
}
