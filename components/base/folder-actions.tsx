"use client"

import { useState } from "react"
import { useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Doc } from "@/convex/_generated/dataModel"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { MoreHorizontal, Edit2Icon, TrashIcon, MoveIcon } from "lucide-react"
import { RenameFolderDialog } from "@/components/base/rename-folder-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { MoveFolderDialog } from "../kb/move-folder-dialog"

export function FolderActions({ folder, open, onOpenChange }: { folder: Doc<"folders">; open?: boolean; onOpenChange?: (open: boolean) => void }) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [dialog, setDialog] = useState<"rename" | "move" | null>(null)
  const deleteFolder = useMutation(api.folders.deleteFolder)

  return (
    <>
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir esta pasta?</AlertDialogTitle>
            <AlertDialogDescription>Confirme se deseja excluir a pasta “{folder.name}”.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={async () => {
                try {
                  await deleteFolder({ folderId: folder._id })
                  toast.success("Pasta excluída com sucesso!")
                } catch {
                  toast.error("Não foi possível excluir a pasta.")
                }
              }}
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`Ações de ${folder.name}`} className="grid size-10 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground">
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setDialog("rename")}><Edit2Icon /> Renomear</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setDialog("move")}><MoveIcon /> Mover</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-red-600 focus:text-red-600"
            onSelect={() => setIsDeleteOpen(true)}
          >
            <TrashIcon className="w-4 h-4 mr-2" /> Excluir
          </DropdownMenuItem>

        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === "rename" && <RenameFolderDialog folder={folder} onOpenChange={() => setDialog(null)} />}
      {dialog === "move" && <MoveFolderDialog folder={folder} onOpenChange={() => setDialog(null)} />}
    </>
  )
}
