"use client"

import { FolderPlus, Search } from "lucide-react"
import { FolderTree } from "./folder-tree"
import { useSelectedFolder } from "./selected-folder-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Doc, Id } from "@/convex/_generated/dataModel"

export interface KnowledgeSidebarProps {
  folders: Doc<"folders">[]
  highlightedId?: Id<"folders"> | null
  onHighlight?: (id: Id<"folders">) => void
  fileCounts: Record<string, number>
  onSelect: (id: Id<"folders"> | null) => void
  onCreate: () => void
  search: string
  onSearch: (value: string) => void
  onSearchSubmit?: () => void
}

export function KnowledgeSidebar({ folders, highlightedId, onHighlight, fileCounts, onSelect, onCreate, search, onSearch, onSearchSubmit }: KnowledgeSidebarProps) {
  const { selectedFolderId: selectedId } = useSelectedFolder()
  return (
    <nav aria-label="Pastas do Drive" className="flex min-h-0 flex-1 flex-col gap-3">
      <form className="relative shrink-0" onSubmit={(event) => { event.preventDefault(); onSearchSubmit?.() }}>
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Buscar no Drive" type="search" placeholder="Buscar no Drive" className="h-10 pl-9"
          value={search} onChange={(event) => onSearch(event.target.value)} />
      </form>
      <div className="flex shrink-0 items-center justify-between gap-1">
        <Button variant={selectedId ? "ghost" : "secondary"} onClick={() => onSelect(null)} aria-current={selectedId === null ? "location" : undefined}>Todas as pastas</Button>
        <Button variant="ghost" size="icon" aria-label="Criar pasta na raiz" onClick={onCreate}><FolderPlus /></Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3">
        <FolderTree folders={folders} fileCounts={fileCounts} selectedId={selectedId}
          highlightedId={highlightedId} onSelect={onHighlight} onOpen={onSelect} />
      </div>
    </nav>
  )
}
