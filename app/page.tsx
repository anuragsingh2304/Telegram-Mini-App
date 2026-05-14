import { redirect } from "next/navigation"
import { mockVideos } from "@/lib/mock-data"

export default function HomePage() {
  const firstId = mockVideos[0]?.id ?? "1"
  redirect(`/watch/${firstId}`)
}
