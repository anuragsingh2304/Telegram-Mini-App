import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Public endpoint — no auth required.
// Returns active ad settings for the mini app (watch/download pages).
// Force dynamic to always get fresh data from DB (not cached at build time)
export const dynamic = "force-dynamic"

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("ads_settings")
    .select(
      "provider, is_enabled, zone_id, script_url, " +
      "monetag_zone_id, monetag_rewarded_interstitial, monetag_rewarded_popup, monetag_in_app_interstitial"
    )
    .eq("provider", "monetag")
    .eq("is_enabled", true)
    .maybeSingle()

  if (error || !data) {
    return NextResponse.json({ monetag: null })
  }

  // Resolve zone ID — prefer dedicated monetag_zone_id, fall back to generic zone_id
  const zoneId = data.monetag_zone_id || data.zone_id || null

  if (!zoneId) {
    return NextResponse.json({ monetag: null })
  }

  return NextResponse.json({
    monetag: {
      zone_id:               zoneId,
      script_url:            data.script_url || `//libtl.com/sdk.js`,
      rewarded_interstitial: !!data.monetag_rewarded_interstitial,
      rewarded_popup:        !!data.monetag_rewarded_popup,
      in_app_interstitial:   !!data.monetag_in_app_interstitial,
    },
  })
}
