"use client"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"

import { Button } from "@/components/ui/button"
import { useRef, useState } from "react"
import { Upload } from "lucide-react"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import { getFileFormat, uploadFileToStorage } from "@/lib/file-upload"
import { toast } from "sonner"

import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { useOrganization, useUser } from "@clerk/nextjs"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  folderId?: string
}

interface QueuedFile {
  id: string
  file: File
  status: "uploading" | "done" | "failed"
}

export function UploadDialog({ open, onOpenChange, folderId }: Props) {
  const generateUploadUrl = useMutation(api.files.generateUploadUrl)
  const createFile = useMutation(api.files.createFile)

  const { organization } = useOrganization()
  const { user } = useUser()

  const [queue, setQueue] = useState<QueuedFile[]>([])
  const [dragOver, setDragOver] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)

  const orgId = organization?.id ?? user?.id

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setQueue((previous) => previous.filter((item) => item.status === "uploading"))
      setDragOver(false)
    }
    onOpenChange(nextOpen)
  }

  const uploadFile = async (q: QueuedFile, targetOrgId: string) => {
    let status: QueuedFile["status"] = "done"
    try {
      const { type, contentType } = getFileFormat(q.file)
      const storageId = await uploadFileToStorage(await generateUploadUrl(), q.file, contentType)

      await createFile({
        name: q.file.name,
        fileId: storageId,
        orgId: targetOrgId,
        type,
        folderId,
        sizeKb: Math.round(q.file.size / 1024),
      })
    } catch (err) {
      status = "failed"
      console.error("Erro no upload:", err)
    }
    setQueue((prev) => prev.map((item) => item.id === q.id ? { ...item, status } : item))
  }
  
  const addFiles = (files: FileList) => {
    if (!orgId) {
      toast.error("Aguarde o carregamento da sua conta para enviar arquivos.")
      return
    }
    const arr = Array.from(files)
    
    for (const file of arr) {
      const q: QueuedFile = {
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        status: "uploading",
      }
      
      setQueue((prev) => [...prev, q])
      void uploadFile(q, orgId)
    }
  }

  const hasUploadsPending = queue.some((q) => q.status === "uploading")

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader className="shrink-0 pr-8">
          <DialogTitle>Adicionar arquivos</DialogTitle>
          <DialogDescription>
            Envie arquivos como DRAWIO, PDF, MP4, TXT, PNG, JPEG, SVG, HTML, JS e CSS.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-3 overflow-y-auto overscroll-contain pr-1" role="region" aria-label="Seleção e fila de envio" tabIndex={0}>
        {/* DROP */}
        <div
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragOver(false)
            addFiles(e.dataTransfer.files)
          }}
          className={cn(
            "flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-3 sm:p-6",
            dragOver ? "border-primary bg-muted" : "border-border"
          )}
        >
          <Upload className="w-6 h-6" />
          <p className="text-sm">Arraste arquivos ou clique</p>

          <Button onClick={() => inputRef.current?.click()}>
            Selecionar
          </Button>

          <input
            ref={inputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) addFiles(e.target.files)
              e.target.value = ""
            }}
          />
        </div>

        {/* LISTA */}
        {queue.map((q) => (
          <div key={q.id} className="space-y-2 py-2">
            <div className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0 break-all">{q.file.name}</span>
              <span role="status" className="shrink-0 text-xs text-muted-foreground">
                {q.status === "done" ? "Enviado" : q.status === "failed" ? "Falha no envio" : "Enviando…"}
              </span>
            </div>
            {q.status !== "failed" && <Progress value={q.status === "done" ? 100 : null} />}
          </div>
        ))}

        </div>
        <div className="flex shrink-0 justify-end border-t pt-3">
          <Button onClick={() => handleOpenChange(false)}>
            {hasUploadsPending ? "Fechar enquanto envia" : "Fechar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
