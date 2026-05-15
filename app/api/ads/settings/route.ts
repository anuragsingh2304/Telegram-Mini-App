import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

// Public endpoint — no auth required.
// Returns active ad config for the mini app (watch/download pages).
// Force dynamic — always reads fresh from DB (never cached at build time).
export const dynamic = "force-dynamic"

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("ads_settings")
    .select(
      "provider, is_enabled, zone_id, script_url, " +
      "monetag_zone_id, monetag_rewarded_interstitial, monetag_rewarded_popup, monetag_in_app_interstitial, " +
      "adsgram_block_id_reward, adsgram_block_id_interstitial, adsgram_block_id_banner"
    )
    .in("provider", ["monetag", "adsgram"])

  if (error || !data) {
    return NextResponse.json({ monetag: null, adsgram: null })
  }

  const monetagRow = data.find((r) => r.provider === "monetag" && r.is_enabled)
  const adsgramRow  = data.find((r) => r.provider === "adsgram"  && r.is_enabled)

  // ── Monetag ─────────────────────────────────────────────────────────────
  let monetag = null
  if (monetagRow) {
    const zoneId = monetagRow.monetag_zone_id || monetagRow.zone_id || null
    if (zoneId) {
      monetag = {
        zone_id:               zoneId,
        rewarded_interstitial: !!monetagRow.monetag_rewarded_interstitial,
        rewarded_popup:        !!monetagRow.monetag_rewarded_popup,
        in_app_interstitial:   !!monetagRow.monetag_in_app_interstitial,
      }
    }
  }

  // ── AdsGram ──────────────────────────────────────────────────────────────
  let adsgram = null
  if (adsgramRow) {
    const hasAny =
      adsgramRow.adsgram_block_id_reward ||
      adsgramRow.adsgram_block_id_interstitial ||
      adsgramRow.adsgram_block_id_banner
    if (hasAny) {
      adsgram = {
        block_id_reward:       adsgramRow.adsgram_block_id_reward        || null,
        block_id_interstitial: adsgramRow.adsgram_block_id_interstitial  || null,
        block_id_banner:       adsgramRow.adsgram_block_id_banner        || null,
      }
    }
  }

  return NextResponse.json({ monetag, adsgram })
}
