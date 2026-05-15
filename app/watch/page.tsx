"use client"

// This is the entry point for the Telegram Mini App.
// Telegram opens: https://<your-domain>/watch?startapp=<sessionId>
// This page simply renders WatchStreamPage directly — no redirect needed.
// The stream page reads startapp from window.Telegram.WebApp.initDataUnsafe.start_param
// and falls back to the ?startapp= query param.

export { default } from "@/app/watch/stream/page"
