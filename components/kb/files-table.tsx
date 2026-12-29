"use client";

import { useState } from "react";
import type { Id } from "@/convex/_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, ArrowLeftRight, Download, Trash2, Move } from "lucide-react";
import { FileKindIcon } from "./file-icon";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Checkbox } from "../ui/checkbox";
import { toast } from "sonner";
import { MoveFilesDialog } from "./move-files-dialog"; // Importe seu novo dialog
import { ShareButton } from "@/components/base/share-dialog";

interface Props {
  files: FunctionReturnType<typeof api.files.getFiles>;
  onMove: (fileId: Id<"files">) => void;
}

export function FilesTable({ files, onMove }: Props) {
  const [isMoveOpen, setIsMoveOpen] = useState(false);
  const deleteFile = useMutation(api.files.deleteFile);
  const deleteFiles = useMutation(api.files.deleteFiles);

  const [selectedIds, setSelectedIds] = useState<Id<"files">[]>([]);
  const visibleIds = selectedIds.filter((id) => files.some((file) => file._id === id));
  const isAllSelected = visibleIds.length === files.length && files.length > 0;

  const toggleAll = (checked: boolean) => {
    setSelectedIds(checked ? files.map((f) => f.id) : []);
  };

  const toggleOne = (id: Id<"files">, checked: boolean) => {
    setSelectedIds((current) => checked ? [...current, id] : current.filter((i) => i !== id));
  };

  const handleDeleteSelected = async () => {
    try {
      await deleteFiles({ ids: visibleIds });
      toast.success("Arquivos enviados à lixeira.");
      setSelectedIds([]);
    } catch {
      toast.error("Não foi possível excluir os arquivos selecionados.");
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card/40">
      {/* Barra de Ações */}
      {visibleIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-3 py-3 bg-secondary/30 border-b border-border">
          <span className="text-sm font-medium mr-2">{visibleIds.length} selecionados</span>
          <ShareButton fileIds={visibleIds} />
          
          <Button variant="outline" size="sm" onClick={() => setIsMoveOpen(true)}>
            <Move className="w-4 h-4 mr-2" /> Mover
          </Button>

          <Button variant="destructive" size="sm" onClick={handleDeleteSelected}>
            <Trash2 className="w-4 h-4 mr-2" /> Excluir
          </Button>
        </div>
      )}

      {/* Header Responsivo */}
      <div className="grid grid-cols-[1.25rem_minmax(0,1fr)_2.25rem] xl:grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,8rem)_5rem_6rem_2.25rem] gap-2 px-3 py-3 text-xs font-medium text-muted-foreground items-center">
        <Checkbox aria-label="Selecionar arquivos desta página" checked={isAllSelected} onCheckedChange={(checked) => toggleAll(checked === true)} />
        <div>Nome</div>
        <div className="hidden xl:block">Adicionado por</div>
        <div className="hidden xl:block">Tamanho</div>
        <div className="hidden xl:block">Data</div>
        <div />
      </div>

      {/* Rows */}
      <ul className="divide-y divide-border">
        {files.map((file) => (
          <li key={file.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)_2.25rem] xl:grid-cols-[1.25rem_minmax(0,1fr)_minmax(0,8rem)_5rem_6rem_2.25rem] items-center gap-2 px-3 py-3 text-sm transition-colors hover:bg-secondary/20">
            <Checkbox aria-label={`Selecionar ${file.name}`} checked={selectedIds.includes(file.id)} onCheckedChange={(checked) => toggleOne(file.id, !!checked)} />
            
            <div className="flex min-w-0 items-center gap-3">
              <FileKindIcon type={file.type} />
              <span className="truncate text-foreground">{file.name}</span>
            </div>

            <div className="hidden xl:flex items-center gap-2 min-w-0">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="bg-secondary text-[10px]">
                  {initials(file.addedBy.name)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate text-muted-foreground">
                {file.addedBy.name}
              </span>
            </div>

            <div className="hidden xl:block text-muted-foreground">
              {formatSize(file.sizeKb)}
            </div>
            <div className="hidden xl:block text-muted-foreground">
              {formatDate(file.addedAt)}
            </div>

            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={`Ações de ${file.name}`}><MoreHorizontal className="h-4 w-4" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onMove(file.id)}><ArrowLeftRight className="mr-2 h-4 w-4" /> Mover</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => file.url && window.open(file.url, "_blank")}><Download className="mr-2 h-4 w-4" /> Baixar</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => deleteFile({ fileId: file.id })}><Trash2 className="mr-2 h-4 w-4" /> Excluir</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </li>
        ))}
      </ul>

      {/* Diálogo de Mover Múltiplos */}
      <MoveFilesDialog 
        isOpen={isMoveOpen} 
        onOpenChange={setIsMoveOpen} 
        fileIds={visibleIds}
        onSuccess={() => setSelectedIds([])}
      />
    </div>
  );
}

// Helpers
function formatSize(kb: number) { return kb < 1024 ? `${kb} KB` : `${(kb / 1024).toFixed(2)} MB`; }
function formatDate(iso: string) { return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }); }
function initials(name: string) { return name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase(); }
