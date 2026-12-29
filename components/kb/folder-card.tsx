"use client"

import type { Doc } from "@/convex/_generated/dataModel"
import { FileText } from "lucide-react"
import { FolderActions } from "../base/folder-actions"
import { useFolderMenu } from "./use-folder-menu"

export function FolderCard({ folder, fileCount, onClick }: {
  folder: Doc<"folders">
  fileCount: number
  onClick: () => void
}) {
  const menu = useFolderMenu(onClick)

  return (
    <div className="folder-3d relative rounded-2xl transition-shadow hover:shadow-xl">
      <button
        type="button"
        className="flex w-full touch-pan-y select-none flex-col gap-3 rounded-2xl p-4 text-left [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        {...menu.trigger}
      >
        <span aria-hidden="true" className="relative mx-auto block h-32 w-full">
          <span className="folder-3d-tab absolute left-3 top-0 h-3 w-20 rounded-t-lg" />
          <span className="folder-3d-tab absolute inset-x-0 top-2 bottom-0 rounded-xl" />
          {fileCount > 0 && (
            <span className="absolute left-1/2 top-3 flex -translate-x-1/2 -rotate-4 -space-x-2">
              <span className="h-16 w-12 rounded-md bg-zinc-100/95 shadow-md" />
              <span className="h-16 w-12 rotate-3 rounded-md bg-zinc-200/90 shadow-md" />
              {fileCount > 1 && <span className="h-16 w-12 rotate-6 rounded-md bg-white/80 shadow-md" />}
            </span>
          )}
          <span className="folder-3d absolute inset-x-0 bottom-0 top-6 grid place-items-center rounded-xl border-t border-white/5">
            {fileCount === 0 && <FileText className="size-6 text-zinc-100/75" />}
          </span>
        </span>
        <span className="block w-full min-w-0 pr-9">
          <span className="block truncate text-sm font-medium text-foreground" title={folder.name}>{folder.name}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{fileCount} {fileCount === 1 ? "arquivo" : "arquivos"}</span>
        </span>
      </button>
      <div className="absolute right-2 bottom-2">
        <FolderActions folder={folder} open={menu.open} onOpenChange={menu.setOpen} />
      </div>
    </div>
  )
}
