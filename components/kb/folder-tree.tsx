"use client"

import { ChevronRight, Folder, FolderOpen } from "lucide-react"
import { useMemo, useState } from "react"
import { FolderActions } from "../base/folder-actions"
import { useFolderMenu } from "./use-folder-menu"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { cn } from "@/lib/utils"

interface TreeNode {
  folder: Doc<"folders">
  children: TreeNode[]
}

interface TreeProps {
  folders: Doc<"folders">[]
  fileCounts: Record<string, number>
  selectedId: Id<"folders"> | null
  highlightedId?: Id<"folders"> | null
  onSelect?: (id: Id<"folders">) => void
  onOpen: (id: Id<"folders">) => void
}

type RowProps = Omit<TreeProps, "folders"> & {
  activePath: Set<string>
  node: TreeNode
  depth: number
}

function TreeRow({ node, depth, selectedId, highlightedId, onSelect, onOpen, fileCounts, activePath }: RowProps) {
  const id = node.folder._id
  const [expanded, setExpanded] = useState<boolean>()
  const menu = useFolderMenu((mouse) => {
    if (mouse && onSelect) onSelect(id)
    else onOpen(id)
  })
  const isSelected = selectedId === id
  const onPath = activePath.has(id)
  const isExpanded = expanded ?? (depth === 0 || onPath)
  return (
    <li>
      <div className={cn("flex min-w-0 items-center gap-0.5 rounded-md", isSelected && "bg-secondary",
        highlightedId === id && !isSelected && "ring-1 ring-inset ring-border")}
        style={{ marginInlineStart: Math.min(depth, 5) * 10 }}>
        {node.children.length > 0 ? (
          <button type="button" aria-label={`${isExpanded ? "Recolher" : "Expandir"} ${node.folder.name}`} aria-expanded={isExpanded}
            className="grid size-9 shrink-0 place-items-center rounded-md hover:bg-accent/60"
            onClick={() => setExpanded(!isExpanded)}>
            <ChevronRight className={cn("size-4 text-muted-foreground transition-transform", isExpanded && "rotate-90")} />
          </button>
        ) : <span className="w-2 shrink-0" />}
        <button type="button" aria-current={isSelected ? "location" : undefined} title={node.folder.name}
          className="flex min-h-11 min-w-0 flex-1 touch-pan-y select-none items-center gap-2 rounded-md px-1 text-left text-sm [-webkit-touch-callout:none] hover:bg-accent/60"
          {...menu.trigger}
          onDoubleClick={() => onOpen(id)}>
          {isSelected ? <FolderOpen className="size-4 shrink-0" /> : <Folder className="size-4 shrink-0 text-muted-foreground" />}
          <span className="min-w-0 flex-1 truncate">{node.folder.name}</span>
          <span className="text-xs tabular-nums text-muted-foreground">{fileCounts[id] ?? 0}</span>
        </button>
        <FolderActions folder={node.folder} open={menu.open} onOpenChange={menu.setOpen} />
      </div>
      {isExpanded && node.children.length > 0 && (
        <ul className="mt-0.5 space-y-0.5">
          {node.children.map((child) => <TreeRow key={`${child.folder._id}:${activePath.has(child.folder._id)}`} node={child} depth={depth + 1}
            selectedId={selectedId} highlightedId={highlightedId} onSelect={onSelect}
            onOpen={onOpen} fileCounts={fileCounts} activePath={activePath} />)}
        </ul>
      )}
    </li>
  )
}

export function FolderTree({ folders, selectedId, highlightedId, fileCounts, onSelect, onOpen }: TreeProps) {
  const { roots, activePath } = useMemo(() => {
    const nodes = new Map<string, TreeNode>(folders.map((folder) => [folder._id, { folder, children: [] }]))
    const roots: TreeNode[] = []
    for (const node of nodes.values()) {
      const parent = node.folder.parentId && nodes.get(node.folder.parentId)
      if (parent) parent.children.push(node)
      else roots.push(node)
    }
    const activePath = new Set<string>()
    let current: string | undefined = selectedId ?? undefined
    while (current && !activePath.has(current)) {
      activePath.add(current)
      current = nodes.get(current)?.folder.parentId
    }
    return { roots, activePath }
  }, [folders, selectedId])

  if (roots.length === 0) return <p className="px-2 py-3 text-sm text-muted-foreground">Nenhuma pasta.</p>

  return (
    <ul className="space-y-0.5">
      {roots.map((node) => <TreeRow key={`${node.folder._id}:${activePath.has(node.folder._id)}`} node={node} depth={0}
        selectedId={selectedId} highlightedId={highlightedId} onSelect={onSelect}
        onOpen={onOpen} fileCounts={fileCounts} activePath={activePath} />)}
    </ul>
  )
}
