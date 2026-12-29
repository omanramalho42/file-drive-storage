import { httpRouter } from "convex/server"

import { internal } from "./_generated/api"
import { httpAction } from "./_generated/server"
import { attachmentHeader, validShareToken } from "../lib/share"
import { downloadStream, zipChunks } from "../lib/share-download"

const http = httpRouter()

http.route({
  path: "/clerk",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const payloadString = await request.text()
    const headerPayload = request.headers

    try {
      const result = await ctx.runAction(internal.clerk.fulfill, {
        payload: payloadString,
        headers: {
          "svix-id": headerPayload.get("svix-id")!,
          "svix-timestamp": headerPayload.get("svix-timestamp")!,
          "svix-signature": headerPayload.get("svix-signature")!,
        },
      })

      switch (result.type) {
        case "user.created":
          await ctx.runMutation(internal.users.createUser, {
            tokenIdentifier: `https://${process.env.CLERK_FRONTEND_API_URL}|${result.data.id}`,
            name: `${result.data.first_name ?? ""} ${
              result.data.last_name ?? ""
            }`,
            image: result.data.image_url,
            
          })
          break
        case "user.updated":
          await ctx.runMutation(internal.users.updateUser, {
            tokenIdentifier: `https://${process.env.CLERK_FRONTEND_API_URL}|${result.data.id}`,
            name: `${result.data.first_name ?? ""} ${
              result.data.last_name ?? ""
            }`,
            image: result.data.image_url,
          })
          break
        case "organizationMembership.created":
          await ctx.runMutation(internal.users.addOrgIdToUser, {
            tokenIdentifier: `https://${process.env.CLERK_FRONTEND_API_URL}|${result.data.public_user_data.user_id}`,
            orgId: result.data.organization.id,
            role: result.data.role === "org:admin" ? "admin" : "member",
          })
          break
        case "organizationMembership.updated":
          console.log(result.data.role)
          await ctx.runMutation(internal.users.updateRoleInOrgForUser, {
            tokenIdentifier: `https://${process.env.CLERK_FRONTEND_API_URL}|${result.data.public_user_data.user_id}`,
            orgId: result.data.organization.id,
            role: result.data.role === "org:admin" ? "admin" : "member",
          })
          break
        case "organizationMembership.deleted":
          await ctx.runMutation(internal.users.removeOrgFromUser, {
            tokenIdentifier: `https://${process.env.CLERK_FRONTEND_API_URL}|${result.data.public_user_data.user_id}`,
            orgId: result.data.organization.id,
          })
          break
      }

      return new Response(null, {
        status: 200,
      })
    } catch {
      return new Response("Webhook Error", {
        status: 400,
      })
    }
  }),
})

http.route({
  path: "/shared-download",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const search = new URL(request.url).searchParams
    const token = search.get("token") ?? ""
    const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" }
    const unavailable = () => new Response("Este download está indisponível.", { status: 404, headers })
    if (!validShareToken(token)) return unavailable()

    const share = await ctx.runQuery(internal.shares.downloadBundle, { token })
    if (!share || share.expiresAt <= Date.now() || !share.entries.length) return unavailable()
    const first = await ctx.storage.get(share.entries[0].storageId)
    if (!first) return unavailable()

    const source = share.zip
      ? zipChunks(share.entries.map(({ name }) => name), async (index) => {
          const blob = index === 0 ? first : await ctx.storage.get(share.entries[index].storageId)
          if (!blob) throw new Error("Arquivo do ZIP indisponível.")
          return blob.stream()
        })
      : first.stream()
    return new Response(downloadStream(source, () => ctx.runMutation(internal.shares.recordDownload, { id: share.id })), {
      headers: {
        ...headers,
        "Content-Type": share.zip ? "application/zip" : "application/octet-stream",
        "Content-Disposition": attachmentHeader(share.zip ? "arquivos-file-drive.zip" : share.entries[0].name),
        "X-Content-Type-Options": "nosniff",
      },
    })
  }),
})

export default http
