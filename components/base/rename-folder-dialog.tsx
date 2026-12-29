import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Doc } from "@/convex/_generated/dataModel";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";


const formSchema = z.object({
  name: z.string().min(1, "O nome da pasta é obrigatório").max(200),
});

type FormData = z.infer<typeof formSchema>;

export function RenameFolderDialog({
  folder,
  onOpenChange,
}: {
  folder: Doc<"folders">;
  onOpenChange: (open: boolean) => void;
}) {

  const renameFolder = useMutation(api.folders.renameFolder);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: folder.name },
  });

  async function onSubmit(values: FormData) {
    try {
      await renameFolder({ folderId: folder._id, name: values.name });
      toast.success("Pasta renomeada com sucesso!");
      onOpenChange(false);
    } catch {
      toast.error("Não foi possível renomear a pasta.");
    }
  }

  return (
    <Dialog open onOpenChange={(next) => { if (!isSubmitting) onOpenChange(next) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Renomear pasta</DialogTitle>
          <DialogDescription>Altere o nome de {folder.name}.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="folderName">Novo nome da pasta</FieldLabel>
            <Input
              id="folderName"
              placeholder="Digite o novo nome da pasta"
              {...register("name")}
            />
            {errors.name && <FieldError>{errors.name.message}</FieldError>}
          </Field>

          <DialogFooter>
            <Button type="button" variant="ghost" disabled={isSubmitting} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
