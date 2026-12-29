import { ConvexError, v } from "convex/values"
import { mutation, query, type QueryCtx, type MutationCtx } from "./_generated/server"

async function canEditTerms(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity()
  const editors = (process.env.TERMS_EDITOR_USER_IDS ?? "").split(",").map((id) => id.trim())
  return !!identity && editors.includes(identity.subject)
}

export const published = query({
  args: { version: v.optional(v.number()) },
  async handler(ctx, { version }) {
    if (version !== undefined) {
      return await ctx.db.query("serviceTerms").withIndex("by_version", (q) => q.eq("version", version)).unique()
    }
    return await ctx.db.query("serviceTerms").withIndex("by_version").order("desc").first()
  },
})

export const canEdit = query({ args: {}, handler: canEditTerms })

export const publish = mutation({
  args: { content: v.string(), previousVersion: v.number() },
  async handler(ctx, { content, previousVersion }) {
    if (!await canEditTerms(ctx)) throw new ConvexError("Sem permissão para editar os termos.")
    const text = content.trim()
    if (!text || text.length > 30000) throw new ConvexError("Informe um texto de até 30.000 caracteres.")
    const current = await ctx.db.query("serviceTerms").withIndex("by_version").order("desc").first()
    if ((current?.version ?? 0) !== previousVersion) throw new ConvexError("Já existe uma versão mais recente. Confira o texto publicado antes de continuar.")
    if (current?.content === text) return current.version
    const version = previousVersion + 1
    await ctx.db.insert("serviceTerms", { version, content: text })
    return version
  },
})
