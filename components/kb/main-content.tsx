"use client"

import { useMemo, useRef, useState } from "react"
import { useOrganization, useUser } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { ChevronLeft, ChevronRight, FileText, FolderTree as FolderTreeIcon, GridIcon, Loader2, PanelLeftClose, PanelLeftOpen, Plus, RowsIcon, Upload } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileCard } from "../base/file-card"
import { CreateFolderDialog } from "./create-folder-dialog"
import { EmptyState } from "./empty-state"
import { FilesTable } from "./files-table"
import { FolderCard } from "./folder-card"
import { KnowledgeSidebar } from "./knowledge-sidebar"
import { MoveFileDialog } from "./move-file-dialog"
import { UploadDialog } from "./upload-dialog"
import { SelectedFolderProvider, useSelectedFolder } from "./selected-folder-context"

type DriveFile = FunctionReturnType<typeof api.files.getFiles>[number]
const pageSize = 12

export function MainContent() {
  const { organization, isLoaded: organizationLoaded } = useOrganization()
  const { user, isLoaded: userLoaded } = useUser()
  const orgId = organization?.id ?? user?.id

  if (!organizationLoaded || !userLoaded || !orgId) {
    return <p role="status" className="p-4 text-sm text-muted-foreground">Carregando espaço…</p>
  }

  return (
    <SelectedFolderProvider key={orgId}>
      <Workspace orgId={orgId} />
    </SelectedFolderProvider>
  )
}

function Workspace({ orgId }: { orgId: string }) {
  const router = useRouter()
  const folders = useQuery(api.folders.getFolders, { orgId })
  const files = useQuery(api.files.getFiles, { orgId })
  const favorites = useQuery(api.files.getAllFavorites, { orgId })
  const createDoc = useMutation(api.docs.createDoc)
  const { selectedFolderId: selectedId, setSelectedFolderId } = useSelectedFolder()
  const [highlightedId, setHighlightedId] = useState<Id<"folders"> | null>(null)
  const [search, setSearch] = useState("")
  const [mobileOpen, setMobileOpen] = useState(false)
  const [desktopOpen, setDesktopOpen] = useState(true)
  const [createParent, setCreateParent] = useState<Id<"folders"> | null | undefined>()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [moveId, setMoveId] = useState<Id<"files"> | null>(null)
  const [creatingDoc, setCreatingDoc] = useState(false)
  const listing = useRef<HTMLDivElement>(null)

  const folderById = useMemo(() => new Map<string, Doc<"folders">>(folders?.map((folder) => [folder._id, folder])), [folders])
  const fileCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const file of files ?? []) {
      const seen = new Set<string>()
      let id: string | undefined = file.folderId
      while (id && !seen.has(id) && folderById.has(id)) {
        seen.add(id)
        counts[id] = (counts[id] ?? 0) + 1
        id = folderById.get(id)?.parentId
      }
    }
    return counts
  }, [files, folderById])

  const selectedFolder = selectedId ? folderById.get(selectedId) : undefined
  const parent = selectedFolder?.parentId ? folderById.get(selectedFolder.parentId) : undefined
  const query = search.trim().toLocaleLowerCase("pt-BR")
  const visibleFolders = folders?.filter((folder) => query
    ? folder.name.toLocaleLowerCase("pt-BR").includes(query)
    : selectedId ? folder.parentId === selectedId : !folder.parentId || !folderById.has(folder.parentId)) ?? []
  const visibleFiles = files?.filter((file) => query
    ? file.name.toLocaleLowerCase("pt-BR").includes(query)
    : selectedId ? file.folderId === selectedId : !folderById.has(file.folderId)) ?? []
  const favoriteIds = new Set(favorites?.map((favorite) => favorite.fileId))
  const moveFile = files?.find((file) => file._id === moveId)

  function scrollToTop() {
    listing.current?.scrollTo({ top: 0 })
  }

  function selectFolder(id: Id<"folders"> | null) {
    setSelectedFolderId(id)
    setHighlightedId(id)
    setSearch("")
    setMobileOpen(false)
    scrollToTop()
  }

  function searchFiles(value: string) {
    setSearch(value)
    scrollToTop()
  }

  async function addDocument() {
    if (!selectedFolder || creatingDoc) return
    setCreatingDoc(true)
    try {
      const id = await createDoc({ title: "Sem título", orgId, folderId: selectedFolder._id })
      router.push(`/doc/${id}`)
    } catch {
      toast.error("Não foi possível criar o documento.")
    } finally {
      setCreatingDoc(false)
    }
  }

  const sideProps = {
    folders: folders ?? [],
    fileCounts,
    onSelect: selectFolder,
    onCreate: () => {
      setMobileOpen(false)
      setCreateParent(null)
    },
    search,
    onSearch: searchFiles,
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-1">
      {desktopOpen && (
        <aside className="hidden w-72 shrink-0 flex-col gap-3 border-r bg-sidebar p-3 lg:flex">
          <h2 className="px-1 pt-1 text-sm font-semibold">Pastas</h2>
          <KnowledgeSidebar {...sideProps} highlightedId={highlightedId} onHighlight={setHighlightedId} />
        </aside>
      )}
      <section aria-label="Conteúdo da pasta" className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="shrink-0 space-y-3 border-b px-3 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="min-h-10 shrink-0 lg:hidden"><FolderTreeIcon /> Pastas</Button>
              </DialogTrigger>
                <DialogContent className="top-0 left-0 flex h-dvh max-h-dvh w-[min(90vw,22rem)] max-w-none translate-x-0 translate-y-0 flex-col rounded-none bg-sidebar pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-none">
                <DialogTitle className="pr-10">Pastas</DialogTitle>
                <DialogDescription className="sr-only">Navegue pelas pastas do Drive.</DialogDescription>
                <KnowledgeSidebar {...sideProps} onSearchSubmit={() => setMobileOpen(false)} />
              </DialogContent>
            </Dialog>
            <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={desktopOpen ? "Ocultar árvore de pastas" : "Mostrar árvore de pastas"}
              aria-expanded={desktopOpen} onClick={() => setDesktopOpen(!desktopOpen)}>
              {desktopOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
            </Button>
            {selectedId && !query && (
              <Button variant="ghost" size="icon" className="shrink-0" aria-label={parent ? `Voltar para ${parent.name}` : "Voltar para a raiz"} onClick={() => selectFolder(parent?._id ?? null)}>
                <ChevronLeft />
              </Button>
            )}
            <h1 className="min-w-0 break-words text-lg font-semibold leading-tight">
              {query ? "Resultados da busca" : selectedFolder?.name ?? (selectedId ? "Pasta" : "Todas as pastas")}
            </h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" className="min-h-9" onClick={() => setCreateParent(selectedFolder?._id ?? null)}><Plus /> Pasta</Button>
            <Button size="sm" className="min-h-9" onClick={() => setUploadOpen(true)}><Upload /> Adicionar arquivos</Button>
            <Button variant="secondary" size="sm" className="min-h-9" disabled={!selectedFolder || creatingDoc} onClick={() => void addDocument()}><FileText /> Documento</Button>
            {query && <Button variant="ghost" size="sm" onClick={() => searchFiles("")}>Limpar busca</Button>}
          </div>
        </header>
        <div ref={listing} className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6">
          {!folders || !files ? (
            <p role="status" className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Carregando itens…</p>
          ) : (
            <FolderItems key={`${selectedId ?? "root"}:${query}`} folders={visibleFolders} files={visibleFiles} fileCounts={fileCounts}
              query={search.trim()} favoriteIds={favoriteIds} onOpenFolder={selectFolder} onMoveFile={setMoveId}
              onEmptyAction={() => query ? searchFiles("") : setUploadOpen(true)} onPageChange={scrollToTop} />
          )}
        </div>
      </section>
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} folderId={selectedFolder?._id} />
      {createParent !== undefined && (
        <CreateFolderDialog open onOpenChange={(open) => { if (!open) setCreateParent(undefined) }}
          defaultParentId={createParent} onCreated={selectFolder} />
      )}
      {moveFile && (
        <MoveFileDialog file={moveFile} open onOpenChange={(open) => { if (!open) setMoveId(null) }} />
      )}
    </div>
  )
}

function FolderItems({ folders, files, fileCounts, query, favoriteIds, onOpenFolder, onMoveFile, onEmptyAction, onPageChange }: {
  folders: Doc<"folders">[]
  files: DriveFile[]
  fileCounts: Record<string, number>
  query: string
  favoriteIds: Set<Id<"files">>
  onOpenFolder: (id: Id<"folders">) => void
  onMoveFile: (id: Id<"files">) => void
  onEmptyAction: () => void
  onPageChange: () => void
}) {
  const [page, setPage] = useState(1)
  const total = folders.length + files.length
  const pages = Math.ceil(total / pageSize)
  const current = Math.min(page, Math.max(pages, 1))
  const start = (current - 1) * pageSize
  const end = start + pageSize
  const pageFolders = folders.slice(start, end)
  const pageFiles = files.slice(Math.max(0, start - folders.length), Math.max(0, end - folders.length))

  function navigate(next: number) {
    setPage(next)
    onPageChange()
  }

  if (total === 0) {
    return <EmptyState variant={query ? "search" : "files"} query={query} actionLabel={query ? "Limpar busca" : "Adicionar arquivos"} onAction={onEmptyAction} />
  }

  return (
    <div className="space-y-6">
      {query && <p className="text-sm text-muted-foreground">{total} resultado(s) para “{query}”</p>}
      {pageFolders.length > 0 && (
        <section aria-label="Pastas nesta página" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3">
          {pageFolders.map((folder) => <FolderCard key={folder._id} folder={folder} fileCount={fileCounts[folder._id] ?? 0} onClick={() => onOpenFolder(folder._id)} />)}
        </section>
      )}
      {pageFiles.length > 0 && (
        <Tabs defaultValue="grid">
          <TabsList>
            <TabsTrigger value="grid"><GridIcon /> Itens</TabsTrigger>
            <TabsTrigger value="table"><RowsIcon /> Tabela</TabsTrigger>
          </TabsList>
          <TabsContent value="grid" className="mt-3">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3">
              {pageFiles.map((file) => <FileCard key={file._id} file={{ ...file, isFavorited: favoriteIds.has(file._id) }} />)}
            </div>
          </TabsContent>
          <TabsContent value="table" className="mt-3">
            <FilesTable key={current} files={pageFiles} onMove={onMoveFile} />
          </TabsContent>
        </Tabs>
      )}
      {pages > 1 && (
        <nav aria-label="Paginação dos itens" className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p role="status" className="text-sm text-muted-foreground">Itens {start + 1}–{Math.min(end, total)} de {total}</p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Página anterior" disabled={current === 1} onClick={() => navigate(current - 1)}><ChevronLeft /></Button>
            <span className="px-2 text-sm tabular-nums">{current} / {pages}</span>
            <Button variant="outline" size="icon" aria-label="Próxima página" disabled={current === pages} onClick={() => navigate(current + 1)}><ChevronRight /></Button>
          </div>
        </nav>
      )}
    </div>
  )
}
