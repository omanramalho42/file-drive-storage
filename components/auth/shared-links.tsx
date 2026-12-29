"use client"

import { useMutation, usePaginatedQuery } from "convex/react"
import { Download, Link2, Link2Off } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { publicSharePath } from "@/lib/share"
import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export function SharedLinks() {
  const { results, status, loadMore } = usePaginatedQuery(api.shares.mine, {}, { initialNumItems: 12 })
  const revoke = useMutation(api.shares.revoke)
  const [selected, setSelected] = useState<Id<"fileShares"> | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  async function copy(token: string) {
    try {
      await navigator.clipboard.writeText(new URL(publicSharePath(token), window.location.origin).href)
      toast.success("Link copiado.")
    } catch {
      toast.error("Não foi possível copiar o link.")
    }
  }

  async function revokeSelected() {
    if (!selected) return
    try {
      await revoke({ id: selected })
      toast.success("Link revogado.")
    } catch {
      toast.error("Não foi possível revogar o link.")
    }
  }

  return (
    <section id="compartilhamentos" className="scroll-mt-4 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 font-semibold"><Link2 className="size-4" /> Links compartilhados</h2>
      {status === "LoadingFirstPage" && <p role="status" className="text-sm text-muted-foreground">Carregando compartilhamentos…</p>}
      {status === "Exhausted" && !results.length && <p className="text-sm text-muted-foreground">Você ainda não criou links públicos.</p>}
      <ul className="divide-y">
        {results.map(({ _id, token, title, zip, expiresAt, revokedAt, downloads, count }) => (
          <li key={_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 space-y-1">
              <p className="break-all text-sm font-medium">{zip && count > 1 ? `ZIP · ${title} + ${count - 1} arquivo(s)` : title}</p>
              <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                <Download aria-hidden="true" className="size-3.5" /> {downloads} {downloads === 1 ? "download" : "downloads"}
                <span aria-hidden="true">·</span>
                {revokedAt ? "Revogado" : expiresAt <= now ? "Expirado" : `Válido até ${new Date(expiresAt).toLocaleDateString("pt-BR")}`}
              </p>
            </div>
            {!revokedAt && expiresAt > now && (
              <div className="flex gap-1">
                <Button size="sm" variant="outline" onClick={() => void copy(token)}><Link2 /> Copiar</Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected(_id)}><Link2Off /> Revogar</Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {(status === "CanLoadMore" || status === "LoadingMore") && (
        <Button variant="outline" disabled={status === "LoadingMore"} onClick={() => loadMore(12)}>Ver mais links</Button>
      )}
      <AlertDialog open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revogar link público?</AlertDialogTitle>
            <AlertDialogDescription>Quem tiver o link perderá o acesso a novos downloads. O total registrado ficará no seu histórico.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void revokeSelected()}>Revogar link</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
