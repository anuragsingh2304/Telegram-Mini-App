// Catch-all redirect: /watch/<sessionId>  →  /watch?startapp=<sessionId>
// This handles old-format bot buttons that appended the ID as a path segment.
import { redirect } from "next/navigation"

interface Props {
  params: Promise<{ id: string }>
}

export default async function WatchIdPage({ params }: Props) {
  const { id } = await params
  redirect(`/watch?startapp=${encodeURIComponent(id)}`)
}
