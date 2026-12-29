"use client"

import { useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function MoveFolderDialog({ folder, onOpenChange }: { folder: Doc<"folders">; onOpenChange: (open: boolean) => void }) {
  const [targetId, setTargetId] = useState(folder.parentId ?? "root")
  const [moving, setMoving] = useState(false)
  const moveFolder = useMutation(api.folders.moveFolder)
  const folders = useQuery(api.folders.getFolders, { orgId: folder.orgId }) ?? []
  const parents = new Map<string, string | undefined>(folders.map((item) => [item._id, item.parentId]))
  const destinations = folders.filter((item) => {
    const seen = new Set<string>()
    let ancestor: string | undefined = item._id
    while (ancestor && !seen.has(ancestor)) {
      if (ancestor === folder._id) return false
      seen.add(ancestor)
      ancestor = parents.get(ancestor)
    }
    return !ancestor
  })

  async function handleMove() {
    if (moving) return
    setMoving(true)
    try {
      await moveFolder({
        folderId: folder._id,
        parentId: targetId === "root" ? undefined : targetId as Id<"folders">,
      })
      toast.success("Pasta movida.")
      onOpenChange(false)
    } catch {
      toast.error("Não foi possível mover a pasta.")
    } finally {
      setMoving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!moving) onOpenChange(next) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mover pasta</DialogTitle>
          <DialogDescription>Escolha o destino de {folder.name}.</DialogDescription>
        </DialogHeader>
        <Select value={targetId} onValueChange={setTargetId}>
          <SelectTrigger aria-label="Pasta de destino"><SelectValue placeholder="Selecione a pasta de destino" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="root">Raiz do Drive</SelectItem>
            {destinations.map((item) => <SelectItem key={item._id} value={item._id}>{item.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button disabled={moving || targetId === (folder.parentId ?? "root")} onClick={() => void handleMove()}>Mover</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
