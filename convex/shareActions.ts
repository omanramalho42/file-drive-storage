"use node"

import { randomUUID } from "node:crypto"
import { v } from "convex/values"
import { action } from "./_generated/server"
import { internal } from "./_generated/api"

export const create = action({
  args: { fileIds: v.array(v.id("files")), zip: v.boolean() },
  async handler(ctx, args): Promise<{ token: string; expiresAt: number }> {
    return await ctx.runMutation(internal.shares.create, { ...args, token: randomUUID() })
  },
})
