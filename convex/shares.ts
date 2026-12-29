import { paginationOptsValidator } from "convex/server"
import { ConvexError, v } from "convex/values"
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from "./_generated/server"
import type { Doc } from "./_generated/dataModel"
import { maxSharedFiles, maxShareBytes, shareDurationDays, validShareToken } from "../lib/share"

function canPublish(creator: Doc<"users">, file: Doc<"files">) {
  if (file.shouldDelete) return false
  const personal = creator.tokenIdentifier.endsWith(`|${file.orgId}`)
  const role = creator.orgIds.find(({ orgId }) => orgId === file.orgId)?.role
  return (personal || !!role) && (file.userId === creator._id || role === "admin")
}

async function signedInUser(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity()
  if (!identity) return null
  return await ctx.db.query("users").withIndex("by_tokenIdentifier", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier)).first()
}

export const create = internalMutation({
  args: { token: v.string(), fileIds: v.array(v.id("files")), zip: v.boolean() },
  async handler(ctx, { token, fileIds, zip }) {
    const user = await signedInUser(ctx)
    if (!user) throw new ConvexError("Entre para criar um link público.")
    const ids = [...new Set(fileIds)]
    if (ids.length < 1 || ids.length > maxSharedFiles || (!zip && ids.length !== 1)) {
      throw new ConvexError(`Selecione até ${maxSharedFiles} arquivos para criar um ZIP.`)
    }
    const files = await Promise.all(ids.map((id) => ctx.db.get("files", id)))
    const first = files[0]
    let total = 0
    for (const file of files) {
      if (!file || file.orgId !== first?.orgId || !canPublish(user, file)) {
        throw new ConvexError("Você só pode compartilhar arquivos seus ou de uma organização que administra.")
      }
      const storage = await ctx.db.system.get("_storage", file.fileId)
      if (!storage) throw new ConvexError("Um dos arquivos está indisponível.")
      total += storage.size
    }
    if (!first || total > maxShareBytes) {
      throw new ConvexError("O download compartilhado pode ter até 96 MB no total.")
    }

    const expiresAt = Date.now() + shareDurationDays * 24 * 60 * 60 * 1000
    await ctx.db.insert("fileShares", { token, fileIds: ids, zip, orgId: first.orgId, creatorId: user._id, expiresAt, downloads: 0 })
    return { token, expiresAt }
  },
})

async function resolve(ctx: QueryCtx, token: string) {
  if (!validShareToken(token)) return null
  const share = await ctx.db.query("fileShares").withIndex("by_token", (q) => q.eq("token", token)).unique()
  if (!share || share.revokedAt || share.expiresAt <= Date.now()) return null
  const creator = await ctx.db.get("users", share.creatorId)
  if (!creator) return null
  const files = await Promise.all(share.fileIds.map((id) => ctx.db.get("files", id)))
  const entries = []
  for (const file of files) {
    if (!file || file.orgId !== share.orgId || !canPublish(creator, file)) return null
    entries.push({ name: file.name, storageId: file.fileId })
  }
  return { id: share._id, expiresAt: share.expiresAt, zip: share.zip, entries }
}

export const publicInfo = query({
  args: { token: v.string() },
  async handler(ctx, { token }) {
    const share = await resolve(ctx, token)
    if (!share) return null
    return { expiresAt: share.expiresAt, zip: share.zip, names: share.entries.map(({ name }) => name) }
  },
})

export const downloadBundle = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => resolve(ctx, token),
})

export const recordDownload = internalMutation({
  args: { id: v.id("fileShares") },
  async handler(ctx, { id }) {
    const share = await ctx.db.get("fileShares", id)
    if (share) await ctx.db.patch("fileShares", id, { downloads: share.downloads + 1 })
  },
})

export const mine = query({
  args: { paginationOpts: paginationOptsValidator },
  async handler(ctx, { paginationOpts }) {
    const user = await signedInUser(ctx)
    if (!user) return { page: [], isDone: true, continueCursor: "" }
    const result = await ctx.db.query("fileShares")
      .withIndex("by_creatorId_and_expiresAt", (q) => q.eq("creatorId", user._id))
      .order("desc").paginate(paginationOpts)
    return {
      ...result,
      page: await Promise.all(result.page.map(async ({ _id, token, expiresAt, zip, fileIds, downloads, revokedAt }) => {
        const file = fileIds[0] && await ctx.db.get("files", fileIds[0])
        return { _id, token, expiresAt, zip, downloads, revokedAt, count: fileIds.length, title: file?.name ?? "Arquivo indisponível" }
      })),
    }
  },
})

export const revoke = mutation({
  args: { id: v.id("fileShares") },
  async handler(ctx, { id }) {
    const user = await signedInUser(ctx)
    const share = await ctx.db.get("fileShares", id)
    if (!share) return
    if (!user || share.creatorId !== user._id) throw new ConvexError("Sem permissão para revogar este link.")
    if (!share.revokedAt) await ctx.db.patch("fileShares", id, { revokedAt: Date.now() })
  },
})
