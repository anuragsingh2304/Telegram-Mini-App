"use client"

import { motion } from "framer-motion"
import { CheckCircle, Mail } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function SignUpSuccessPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-2">
      <motion.div
        className="w-full max-w-sm text-center"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {/* Success Icon */}
        <motion.div
          className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4"
          initial={{ scale: 0.8 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.1 }}
        >
          <CheckCircle className="w-8 h-8 text-primary" />
        </motion.div>

        {/* Title */}
        <h1 className="text-xl font-semibold text-foreground mb-2">Check Your Email</h1>
        <p className="text-sm text-muted-foreground mb-6">
          We&apos;ve sent you a confirmation link. Please check your email to verify your account.
        </p>

        {/* Email Icon */}
        <motion.div
          className="bg-card border border-border/50 rounded-sm p-4 violet-glow-sm mb-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-primary/20 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="text-xs font-medium text-foreground">Confirmation Email Sent</p>
              <p className="text-[10px] text-muted-foreground">Click the link in your email to continue</p>
            </div>
          </div>
        </motion.div>

        {/* Back to Login */}
        <Link href="/auth/login">
          <Button variant="outline" className="w-full h-9 text-sm rounded-sm">
            Back to Login
          </Button>
        </Link>

        {/* Resend */}
        <p className="text-[10px] text-muted-foreground mt-4">
          Didn&apos;t receive the email? Check your spam folder or{" "}
          <button className="text-primary hover:underline">resend</button>
        </p>
      </motion.div>
    </div>
  )
}
