import { z } from "zod"

export const maxBatchFiles = 20

export const organizeRequest = z.object({
  instruction: z.string().trim().min(1).max(1500),
  context: z.array(z.object({
    instruction: z.string().max(1500),
    clarification: z.string().max(500),
  })).max(4).optional(),
  files: z.array(z.object({
    name: z.string().min(1).max(255),
    type: z.string().max(20),
  })).min(1).max(maxBatchFiles),
  folders: z.array(z.string().min(1).max(1000)).max(500),
})

export const organizePlan = z.object({
  clarification: z.string().max(500),
  placements: z.array(z.object({
    file: z.number().int().nonnegative(),
    folder: z.number().int().min(-1),
    newFolder: z.string().trim().max(120),
  })).max(maxBatchFiles),
})
