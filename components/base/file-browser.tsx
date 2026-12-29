"use client"
import { useOrganization, useUser } from "@clerk/nextjs"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { UploadButton } from "@/components/base/upload-button"
import { FileCard } from "@/components/base/file-card"
import Image from "next/image"
import { ChevronLeft, ChevronRight, GridIcon, Loader2, RowsIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SearchBar } from "@/components/base/search-bar"
import { useState } from "react"
import { DataTable } from "@/components/base/file-table"
import { columns } from "@/components/base/columns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { ShareButton } from "./share-dialog"

function Placeholder() {
  return (
    <div className="flex flex-col gap-8 w-full items-center mt-24">
      <Image
        alt="an image of a picture and directory icon"
        width="300"
        height="300"
        src="/empty.svg"
      />
      <div className="text-2xl">Você não tem arquivos, faça o upload de um agora.</div>
      <UploadButton />
    </div>
  );
}

export function FileBrowser({
  title,
  favoritesOnly,
  deletedOnly,
}: {
  title: string;
  favoritesOnly?: boolean;
  deletedOnly?: boolean;
}) {
  const organization = useOrganization();
  const user = useUser();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<Doc<"files">["type"] | "all">("all");
  const [pagination, setPagination] = useState({ scope: "", page: 1 })
  const [selection, setSelection] = useState<{ orgId: string | undefined; ids: Id<"files">[] } | null>(null)

  let orgId: string | undefined = undefined;
  if (organization.isLoaded && user.isLoaded) {
    orgId = organization.organization?.id ?? user.user?.id;
  }

  const favorites = useQuery(
    api.files.getAllFavorites,
    orgId ? { orgId } : "skip"
  );

  const files = useQuery(
    api.files.getFiles,
    orgId
      ? {
          orgId,
          type: type === "all" ? undefined : type,
          query,
          favorites: favoritesOnly,
          deletedOnly,
        }
      : "skip"
  );
  const isLoading = files === undefined;
  const selecting = !deletedOnly && selection !== null && selection.orgId === orgId
  const selectedIds = selecting ? selection.ids : []

  function selectFile(id: Id<"files">, checked: boolean) {
    setSelection({ orgId, ids: checked ? [...new Set([...selectedIds, id])] : selectedIds.filter((item) => item !== id) })
  }

  const viewColumns: typeof columns = selecting ? [{
    id: "share-selection",
    header: "Selecionar",
    cell: ({ row }) => (
      <Checkbox aria-label={`Selecionar ${row.original.name}`} checked={selectedIds.includes(row.original._id)}
        onCheckedChange={(checked) => selectFile(row.original._id, checked === true)} />
    ),
  }, ...columns] : columns

  const scope = JSON.stringify([orgId, query, type, favoritesOnly, deletedOnly])
  const total = files?.length ?? 0
  const pageSize = 12
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(pagination.scope === scope ? pagination.page : 1, pages)
  const start = (page - 1) * pageSize
  const favoriteIds = new Set(favorites?.map((favorite) => favorite.fileId))
  const modifiedFiles =
    files?.slice(start, start + pageSize).map((file) => ({
      ...file,
      isFavorited: favoriteIds.has(file.id),
    })) ?? [];

  return (
    <div>
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h1 className="text-3xl md:text-4xl font-bold">{title}</h1>

          <UploadButton />
        </div>

        <SearchBar query={query} setQuery={(next) => {
          setQuery(next)
          setPagination({ scope: "", page: 1 })
        }} />
        {!deletedOnly && (!!files?.length || selecting) && (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="outline" aria-pressed={selecting}
              onClick={() => setSelection(selecting ? null : { orgId, ids: [] })}>
              {selecting ? "Cancelar seleção" : "Selecionar para compartilhar"}
            </Button>
            {selecting && selectedIds.length > 0 && <ShareButton fileIds={selectedIds} />}
          </div>
        )}
      </div>

      <Tabs defaultValue="grid">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TabsList className="mb-2">
            <TabsTrigger value="grid" className="flex gap-2 items-center">
              <GridIcon />
              items
            </TabsTrigger>
            <TabsTrigger value="table" className="flex gap-2 items-center">
              <RowsIcon /> Tabela
            </TabsTrigger>
          </TabsList>

          <div className="flex gap-2 items-center">
            <Label htmlFor="type-select">Tipo do filtro</Label>
            <Select
              value={type}
              onValueChange={(newType) => {
                setType(newType as typeof type);
                setPagination({ scope: "", page: 1 })
              }}
            >
              <SelectTrigger id="type-select" className="w-45">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="image">Imagem</SelectItem>
                <SelectItem value="audio">Áudio</SelectItem>
                <SelectItem value="csv">CSV</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading && (
          <div className="flex flex-col gap-8 w-full items-center mt-24">
            <Loader2 className="h-32 w-32 animate-spin text-gray-500" />
            <div className="text-2xl">Carregando seus arquivos...</div>
          </div>
        )}

        <TabsContent value="grid">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3">
            {modifiedFiles?.map((file) => {
              return (
                <div key={file.id} className="min-w-0 space-y-2">
                  {selecting && (
                    <label className="flex min-h-9 cursor-pointer items-center gap-2 rounded-md border px-2 text-xs">
                      <Checkbox aria-label={`Selecionar ${file.name}`} checked={selectedIds.includes(file._id)}
                        onCheckedChange={(checked) => selectFile(file._id, checked === true)} />
                      <span>{selectedIds.includes(file._id) ? "Selecionado" : "Selecionar"}</span>
                    </label>
                  )}
                  <FileCard file={file} />
                </div>
              );
            })}
          </div>
        </TabsContent>
        <TabsContent value="table">
          <DataTable
            columns={viewColumns}
            data={modifiedFiles}
          />
        </TabsContent>
      </Tabs>

      {pages > 1 && (
        <nav aria-label="Paginação dos arquivos" className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p role="status" className="text-sm text-muted-foreground">Arquivos {start + 1}–{Math.min(start + pageSize, total)} de {total}</p>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon" aria-label="Página anterior" disabled={page === 1}
              onClick={() => setPagination({ scope, page: page - 1 })}><ChevronLeft /></Button>
            <span className="px-2 text-sm tabular-nums">{page} / {pages}</span>
            <Button variant="outline" size="icon" aria-label="Próxima página" disabled={page === pages}
              onClick={() => setPagination({ scope, page: page + 1 })}><ChevronRight /></Button>
          </div>
        </nav>
      )}
      {files?.length === 0 && <Placeholder />}
    </div>
  );
}
