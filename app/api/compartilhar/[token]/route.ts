import { validShareToken } from "@/lib/share"

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }

export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!validShareToken(token)) return new Response("Link inválido.", { status: 404, headers })
  const cloud = process.env.NEXT_PUBLIC_CONVEX_URL
  const site = process.env.NEXT_PUBLIC_CONVEX_SITE_URL || (cloud?.endsWith(".convex.cloud") ? cloud.replace(/\.convex\.cloud$/, ".convex.site") : undefined)
  if (!site) return new Response("Download indisponível.", { status: 503, headers })
  const destination = new URL("/shared-download", site)
  destination.searchParams.set("token", token)
  return new Response(null, { status: 307, headers: { ...headers, Location: destination.href } })
}
