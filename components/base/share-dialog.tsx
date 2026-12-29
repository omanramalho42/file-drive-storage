"use client"

import { useAction } from "convex/react"
import { ConvexError } from "convex/values"
import { Copy, Link2 } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { maxSharedFiles, publicSharePath, shareDurationDays } from "@/lib/share"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"

export function ShareButton({ fileIds }: { fileIds: Id<"files">[] }) {
  const [files, setFiles] = useState<Id<"files">[]>([])
  return (
    <>
      <Button type="button" variant="outline" size="sm" disabled={!fileIds.length} onClick={() => setFiles(fileIds)}>
        <Link2 /> Compartilhar{fileIds.length > 1 ? ` ${fileIds.length} arquivos` : ""}
      </Button>
      {files.length > 0 && <ShareDialog fileIds={files} onClose={() => setFiles([])} />}
    </>
  )
}

export function ShareDialog({ fileIds, onClose }: { fileIds: Id<"files">[]; onClose: () => void }) {
  const create = useAction(api.shareActions.create)
  const [zip, setZip] = useState(fileIds.length > 1)
  const [url, setUrl] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function createLink() {
    if (busy || fileIds.length > maxSharedFiles) return
    setBusy(true)
    setError("")
    try {
      const { token } = await create({ fileIds, zip })
      setUrl(new URL(publicSharePath(token), window.location.origin).href)
    } catch (err) {
      setError(err instanceof ConvexError && typeof err.data === "string" ? err.data : "Não foi possível criar o link.")
    } finally {
      setBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copiado.")
    } catch {
      toast.error("Selecione o endereço no campo para copiar.")
    }
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!next && !busy) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{fileIds.length > 1 ? `Compartilhar ${fileIds.length} arquivos` : "Compartilhar arquivo"}</DialogTitle>
          <DialogDescription>Qualquer pessoa com o link pode baixar os arquivos por {shareDurationDays} dias, sem precisar de conta.</DialogDescription>
        </DialogHeader>
        {url ? (
          <div className="space-y-3">
            <Label htmlFor="public-share-url">Link da página de download</Label>
            <div className="flex gap-2">
              <Input id="public-share-url" value={url} readOnly onFocus={(event) => event.target.select()} />
              <Button variant="outline" size="icon" className="shrink-0" aria-label="Copiar link" onClick={() => void copy()}><Copy /></Button>
            </div>
            <Link href="/dashboard/configuracoes#compartilhamentos" onClick={onClose} className="text-sm underline underline-offset-4">Ver downloads e gerenciar links</Link>
          </div>
        ) : (
          <>
            {fileIds.length === 1 ? (
              <div className="flex items-center gap-2">
                <Checkbox id="share-as-zip" checked={zip} onCheckedChange={(checked) => setZip(checked === true)} disabled={busy} />
                <Label htmlFor="share-as-zip">Disponibilizar em ZIP</Label>
              </div>
            ) : <p className="text-sm text-muted-foreground">O download reúne a seleção em um único ZIP.</p>}
            {fileIds.length > maxSharedFiles && <p role="alert" className="text-sm text-destructive">Selecione até {maxSharedFiles} arquivos por link.</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <DialogFooter>
              <Button disabled={busy || fileIds.length > maxSharedFiles} onClick={() => void createLink()}>
                <Link2 /> {busy ? "Criando…" : "Criar link público"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
