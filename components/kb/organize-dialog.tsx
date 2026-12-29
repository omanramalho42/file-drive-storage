"use client"

import { useOrganization, useUser } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { Sparkles } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { getFileFormat, uploadFileToStorage } from "@/lib/file-upload"
import { maxBatchFiles, organizePlan } from "@/lib/organize-plan"

type Destination = { folderId?: Id<"folders">; newFolder?: string; label: string }

function folderOptions(folders: Doc<"folders">[]) {
  const byId = new Map<string, Doc<"folders">>(folders.map((folder) => [folder._id, folder]))
  return folders.map((folder) => {
    const names = [folder.name]
    const seen = new Set<string>([folder._id])
    let parent = folder.parentId
    while (parent && !seen.has(parent)) {
      const entry = byId.get(parent)
      if (!entry) break
      names.unshift(entry.name)
      seen.add(parent)
      parent = entry.parentId
    }
    return { id: folder._id, label: names.join(" / ") }
  }).sort((a, b) => a.label.localeCompare(b.label, "pt-BR"))
}

export function OrganizeDialog() {
  const { organization } = useOrganization()
  const { user } = useUser()
  const orgId = organization?.id ?? user?.id
  return orgId ? <OrganizeBatch key={orgId} orgId={orgId} /> : null
}

function OrganizeBatch({ orgId }: { orgId: string }) {
  const [open, setOpen] = useState(false)
  const folders = useQuery(api.folders.getFolders, open ? { orgId } : "skip")
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const saveBatch = useMutation(api.files.createOrganizedFiles)
  const [files, setFiles] = useState<File[]>([])
  const [instruction, setInstruction] = useState("")
  const [destinations, setDestinations] = useState<Destination[]>([])
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")
  const [question, setQuestion] = useState("")
  const uploaded = useRef(new Map<File, Id<"_storage">>())

  async function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!folders || !files.length || busy) return
    setBusy("Preparando o plano…")
    setError("")
    setQuestion("")
    setDestinations([])
    try {
      const options = folderOptions(folders)
      if (options.length > 500 || options.some(({ label }) => label.length > 1000)) {
        throw new Error("O espaço excede o limite de pastas que o assistente consegue consultar.")
      }
      const response = await fetch("/api/organizar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction,
          files: files.map((file) => ({ name: file.name, type: getFileFormat(file).type })),
          folders: options.map(({ label }) => label),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Não foi possível obter o plano.")
      const result = organizePlan.parse(data)
      if (result.clarification) {
        setQuestion(result.clarification)
        return
      }
      setDestinations(result.placements.sort((a, b) => a.file - b.file).map(({ folder, newFolder }) => {
        const existing = options[folder]
        if (existing) return { folderId: existing.id, label: existing.label }
        if (newFolder) return { newFolder, label: `${newFolder} (nova pasta)` }
        return { label: "Raiz do Drive" }
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível preparar o plano.")
    } finally {
      setBusy("")
    }
  }

  async function upload() {
    if (busy || !files.length || destinations.length !== files.length) return
    setError("")
    setBusy("Preparando o envio…")
    try {
      const batch = []
      for (const [index, file] of files.entries()) {
        setBusy(`Enviando ${index + 1} de ${files.length}…`)
        const { type, contentType } = getFileFormat(file)
        let fileId = uploaded.current.get(file)
        if (!fileId) {
          fileId = await uploadFileToStorage(await generateUploadUrl(), file, contentType)
          uploaded.current.set(file, fileId)
        }
        const { folderId, newFolder } = destinations[index]
        batch.push({ fileId, name: file.name, type, sizeKb: Math.round(file.size / 1024), folderId, newFolder })
      }
      setBusy("Salvando arquivos nas pastas…")
      await saveBatch({ orgId, files: batch })
      toast.success(`${files.length} arquivo(s) enviado(s) e organizado(s).`)
      uploaded.current.clear()
      setFiles([])
      setDestinations([])
      setInstruction("")
      setOpen(false)
    } catch {
      setError("Não foi possível concluir o envio. Tente novamente para aproveitar os arquivos já enviados.")
    } finally {
      setBusy("")
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!busy) setOpen(next) }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Organizar com IA">
          <Sparkles aria-hidden="true" />
          <span className="hidden sm:inline">Organizar com IA</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Organizar com IA</DialogTitle>
          <DialogDescription>
            Selecione até {maxBatchFiles} arquivos e descreva onde salvá-los. O assistente usa os nomes e tipos dos arquivos e a lista de pastas.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={plan} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="organize-files">Arquivos</Label>
            <Input id="organize-files" type="file" multiple disabled={!!busy} onChange={(event) => {
              const selected = Array.from(event.target.files ?? [])
              setDestinations([])
              setQuestion("")
              setError("")
              uploaded.current.clear()
              if (selected.length > maxBatchFiles) {
                event.target.value = ""
                setFiles([])
                setError(`Selecione no máximo ${maxBatchFiles} arquivos por vez.`)
                return
              }
              setFiles(selected)
            }} />
            {files.length > 0 && <p className="text-sm text-muted-foreground">{files.length} arquivo(s) selecionado(s)</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="organize-instruction">Onde você quer salvar os arquivos?</Label>
            <Textarea id="organize-instruction" required maxLength={1500} disabled={!!busy} value={instruction}
              placeholder="Coloque todos na pasta Campanha. Se ela não existir, crie a pasta."
              onChange={(event) => {
                setInstruction(event.target.value)
                setDestinations([])
                setQuestion("")
                setError("")
              }} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          {question && <p role="status" className="text-sm">{question}</p>}
          {busy && <p role="status" className="text-sm text-muted-foreground">{busy}</p>}
          {destinations.length > 0 && (
            <div className="space-y-2 rounded-lg border p-3">
              <h3 className="text-sm font-semibold">Revise os destinos</h3>
              <ul className="max-h-48 divide-y overflow-y-auto text-sm">
                {destinations.map((destination, index) => (
                  <li key={index} className="py-2">
                    <p className="break-all font-medium">{files[index].name}</p>
                    <p className="break-words text-muted-foreground">{destination.label}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="submit" variant={destinations.length ? "outline" : "default"}
              disabled={!!busy || !folders || !files.length || !instruction.trim()}>
              {destinations.length ? "Refazer plano" : "Gerar plano"}
            </Button>
            {destinations.length > 0 && <Button type="button" onClick={() => void upload()} disabled={!!busy}>Confirmar e enviar</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
