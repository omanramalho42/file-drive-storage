import { ConvexError, v } from "convex/values"
import {
  mutation,
  query,
} from "@/convex/_generated/server"
import type { Doc, Id } from "./_generated/dataModel"
import { hasAccessToOrg } from "@/convex/files"

export const getFolders = query({
  args: { orgId: v.string() },
  async handler(ctx, args) {
    const access = await hasAccessToOrg(ctx, args.orgId)

    if (!access) return []

    return await ctx.db
      .query("folders")
      .withIndex("by_orgId", (q) => q.eq("orgId", args.orgId))
      .collect()
  },
})

export const createFolder = mutation({
  args: {
    name: v.string(),
    orgId: v.string(),
    parentId: v.optional(v.string()),
  },
  async handler(ctx, args) {
    const access = await hasAccessToOrg(ctx, args.orgId)

    if (!access) {
      throw new ConvexError("no access")
    }

    const name = args.name.trim()
    if (!name || name.length > 200) throw new ConvexError("Nome de pasta inválido.")
    if (args.parentId) {
      const parentId = ctx.db.normalizeId("folders", args.parentId)
      const parent = parentId && await ctx.db.get("folders", parentId)
      if (!parent || parent.orgId !== args.orgId) throw new ConvexError("Pasta pai indisponível.")
    }
    return await ctx.db.insert("folders", {
      name,
      orgId: args.orgId,
      parentId: args.parentId,
    })
  },
})

export const deleteFolder = mutation({
  args: { folderId: v.id("folders") },
  async handler(ctx, args) {
    const folder = await ctx.db.get("folders", args.folderId)
    if (!folder || !await hasAccessToOrg(ctx, folder.orgId)) throw new ConvexError("Pasta indisponível.")
    await ctx.db.delete("folders", args.folderId)
  },
});

export const renameFolder = mutation({
  args: { folderId: v.id("folders"), name: v.string() },
  async handler(ctx, args) {
    const folder = await ctx.db.get("folders", args.folderId)
    if (!folder || !await hasAccessToOrg(ctx, folder.orgId)) throw new ConvexError("Pasta indisponível.")
    const name = args.name.trim()
    if (!name || name.length > 200) throw new ConvexError("Nome de pasta inválido.")
    await ctx.db.patch("folders", args.folderId, { name })
  },
});

export const moveFolder = mutation({
  args: { 
    folderId: v.id("folders"), 
    parentId: v.optional(v.id("folders")) // Opcional para mover para a raiz
  },
  async handler(ctx, args) {
    const folder = await ctx.db.get("folders", args.folderId)
    if (!folder || !await hasAccessToOrg(ctx, folder.orgId)) throw new ConvexError("Pasta indisponível.")

    const seen = new Set<Id<"folders">>([folder._id])
    let ancestorId: Id<"folders"> | null | undefined = args.parentId
    while (ancestorId) {
      if (seen.has(ancestorId)) throw new ConvexError("Escolha uma pasta fora deste ramo.")
      seen.add(ancestorId)
      const ancestor: Doc<"folders"> | null = await ctx.db.get("folders", ancestorId)
      if (!ancestor || ancestor.orgId !== folder.orgId) throw new ConvexError("Destino indisponível.")
      ancestorId = ancestor.parentId ? ctx.db.normalizeId("folders", ancestor.parentId) : undefined
    }

    await ctx.db.patch("folders", args.folderId, { parentId: args.parentId })
  },
});
