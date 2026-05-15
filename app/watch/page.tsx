"use client"

// Entry point for the Telegram Mini App.
// Telegram opens: https://<your-domain>/watch?startapp=<sessionId>
// via web_app button — Telegram injects start_param into window.Telegram.WebApp.initDataUnsafe.
// This page is identical to /watch/stream — it IS the stream page.

export { default } from "@/app/watch/stream/page"
