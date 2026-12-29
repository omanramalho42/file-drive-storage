"use client"

import { useOrganization, useUser } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { Check, FolderCheck, Ghost, MessageSquareText, Paperclip, Sparkles, Volume2 } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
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
import { VoiceInput, VoicePreview } from "./voice-input"

type Destination = { folderId?: Id<"folders">; newFolder?: string; label: string }
type Turn = { instruction: string; clarification: string; audio: File | null }

const steps = [
  { label: "Arquivos", icon: Paperclip },
  { label: "Comando", icon: MessageSquareText },
  { label: "Destinos", icon: FolderCheck },
]

const example = "Coloque estes arquivos na pasta Campanha. Crie a pasta se ela não existir."

function speakResponse(text: string) {
  if (!("speechSynthesis" in window)) {
    toast.error("A leitura em voz alta não está disponível neste navegador.")
    return
  }
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = "pt-BR"
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(speech)
}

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
  const [turns, setTurns] = useState<Turn[]>([])
  const [clip, setClip] = useState<File | null>(null)
  const [transcribedClip, setTranscribedClip] = useState<File | null>(null)
  const uploaded = useRef(new Map<File, Id<"_storage">>())
  const resultPane = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && (turns.length > 0 || destinations.length > 0)) {
      resultPane.current?.scrollIntoView({ block: "nearest" })
    }
  }, [open, turns, destinations])

  async function transcribe() {
    if (!clip || busy) return
    setBusy("Transcrevendo o áudio…")
    setError("")
    try {
      const form = new FormData()
      form.set("audio", clip)
      const response = await fetch("/api/organizar/transcrever", { method: "POST", body: form })
      const data = await response.json()
      if (!response.ok || typeof data.text !== "string") {
        throw new Error(data.error || "Não foi possível transcrever o áudio.")
      }
      setInstruction(data.text)
      setTranscribedClip(clip)
      setClip(null)
      setDestinations([])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível transcrever o áudio.")
    } finally {
      setBusy("")
    }
  }

  async function plan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!folders || !files.length || !instruction.trim() || clip || busy) return
    setBusy("Preparando o plano…")
    setError("")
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
          context: turns.map(({ instruction, clarification }) => ({ instruction, clarification })).slice(-4),
          files: files.map((file) => ({ name: file.name, type: getFileFormat(file).type })),
          folders: options.map(({ label }) => label),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || "Não foi possível obter o plano.")
      const result = organizePlan.parse(data)
      setTurns((previous) => [...previous.slice(-4), { instruction: instruction.trim(), clarification: result.clarification, audio: transcribedClip }])
      setInstruction("")
      setTranscribedClip(null)
      if (result.clarification) {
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
      setTurns([])
      setClip(null)
      setTranscribedClip(null)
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
      <DialogContent className="flex max-h-[calc(100dvh-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="flex shrink-0 flex-row items-center gap-3 border-b bg-linear-to-br from-sky-500/10 via-violet-500/10 to-background px-4 py-3 pr-12 text-left sm:px-5 sm:pr-12">
          <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-2xl bg-violet-200 text-violet-800 shadow-sm ring-1 ring-violet-500/20 dark:bg-violet-500/20 dark:text-violet-200">
            <Ghost className="size-7" strokeWidth={1.6} />
          </span>
          <div className="space-y-1">
            <DialogTitle>Lumi, assistente do Drive</DialogTitle>
            <DialogDescription>Organize seus arquivos com um pedido por texto ou voz.</DialogDescription>
          </div>
        </DialogHeader>
        <form onSubmit={plan} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
            <ol aria-label="Passos para organizar arquivos" className="grid grid-cols-3 gap-2">
              {steps.map(({ label, icon: Icon }, index) => {
                const current = destinations.length ? 2 : files.length ? 1 : 0
                const done = index < current
                return (
                  <li key={label} aria-current={index === current ? "step" : undefined}
                    className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border px-1 py-2 text-xs font-medium sm:flex-row sm:justify-center sm:gap-2 ${index === current ? "border-violet-500/45 bg-violet-500/10" : "text-muted-foreground"}`}>
                    {done ? <Check aria-hidden="true" className="size-4" /> : <Icon aria-hidden="true" className="size-4" />}
                    {index + 1}. {label}
                  </li>
                )
              })}
            </ol>
            <div className="space-y-2 rounded-xl border bg-card p-3">
              <Label htmlFor="organize-files">Selecione os arquivos</Label>
              <Input id="organize-files" type="file" multiple disabled={!!busy} onChange={(event) => {
                const selected = Array.from(event.target.files ?? [])
                setDestinations([])
                setTurns([])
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
              {files.length > 0 ? (
                <details className="text-sm text-muted-foreground">
                  <summary className="cursor-pointer">{files.length} arquivo(s) selecionado(s)</summary>
                  <ul className="mt-1 space-y-1 pl-4">{files.map((file, index) => <li key={index} className="break-all">{file.name}</li>)}</ul>
                </details>
              ) : <p className="text-xs text-muted-foreground">Até {maxBatchFiles} arquivos por lote.</p>}
            </div>
            {turns.length > 0 && (
              <ul aria-label="Conversa com Lumi" className="space-y-3">
                {turns.map(({ instruction, clarification, audio }, index) => (
                  <li key={index} className="space-y-2">
                    <div className="ml-auto max-w-[90%] space-y-2 rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground">
                      <p className="whitespace-pre-wrap break-words">{instruction}</p>
                      {audio && <div className="text-foreground"><VoicePreview file={audio} /></div>}
                    </div>
                    {clarification && (
                      <div className="flex max-w-[95%] items-start gap-2 rounded-xl border bg-muted p-3 text-sm">
                        <Ghost className="size-4 shrink-0 text-violet-500" aria-hidden="true" />
                        <p className="min-w-0 flex-1 break-words">{clarification}</p>
                        <Button type="button" size="icon-sm" variant="ghost" aria-label="Escutar resposta da Lumi"
                          onClick={() => speakResponse(clarification)}><Volume2 /></Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="space-y-2 rounded-xl border bg-card p-3">
              <Label htmlFor="organize-instruction">{turns.at(-1)?.clarification ? "Responda à Lumi" : "Onde quer salvar os arquivos?"}</Label>
              <Textarea id="organize-instruction" maxLength={1500} disabled={!!busy} value={instruction}
                placeholder="Escreva seu pedido ou envie um áudio…"
                onChange={(event) => {
                  setInstruction(event.target.value)
                  setDestinations([])
                  setError("")
                }} />
              {transcribedClip && (
                <>
                  <VoicePreview file={transcribedClip} onRemove={() => setTranscribedClip(null)} disabled={!!busy} />
                  <p className="text-xs text-muted-foreground">Revise a transcrição acima antes de enviar a mensagem.</p>
                </>
              )}
              {turns.length === 0 && !instruction && (
                <button type="button" disabled={!!busy} className="text-left text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  onClick={() => setInstruction(example)}>Usar exemplo de organização</button>
              )}
              <VoiceInput clip={clip} onClip={setClip} onError={setError} disabled={!!busy} />
              {clip && (
                <Button type="button" size="sm" variant="secondary" disabled={!!busy} onClick={() => void transcribe()}>
                  Transcrever áudio
                </Button>
              )}
              <p className="text-xs text-muted-foreground">
                Para transcrever, o áudio do comando é enviado à OpenAI. No planejamento, a IA recebe o texto, os nomes e tipos dos arquivos e a lista de pastas.
              </p>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {busy && <p role="status" className="text-sm text-muted-foreground">{busy}</p>}
            <div ref={resultPane}>
              {destinations.length > 0 && (
                <div className="space-y-2 rounded-lg border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">Revise os destinos</h3>
                    <Button type="button" size="icon-sm" variant="ghost" aria-label="Escutar resumo dos destinos"
                      onClick={() => speakResponse(destinations.map((destination, index) => `Arquivo ${index + 1}, ${destination.label}.`).join(" "))}><Volume2 /></Button>
                  </div>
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
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t bg-popover p-3">
            <Button type="submit" variant={destinations.length ? "outline" : "default"}
              disabled={!!busy || !!clip || !folders || !files.length || !instruction.trim()}>
              Enviar mensagem
            </Button>
            {destinations.length > 0 && <Button type="button" onClick={() => void upload()} disabled={!!busy}>Confirmar e enviar</Button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
