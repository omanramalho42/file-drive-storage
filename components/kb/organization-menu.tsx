"use client"

import { useOrganization, useOrganizationList } from "@clerk/nextjs"
import { Building2, Check, ChevronDown, Plus, UserRound } from "lucide-react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function OrganizationMenu() {
  const { organization } = useOrganization()
  const { createOrganization, isLoaded, setActive, userMemberships } = useOrganizationList({
    userMemberships: { infinite: true },
  })
  const [createOpen, setCreateOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState("")

  async function switchTo(id: string | null) {
    if (!setActive || busy || id === (organization?.id ?? null)) return
    setBusy(true)
    try {
      await setActive({ organization: id })
    } catch {
      toast.error("Não foi possível trocar de organização.")
    } finally {
      setBusy(false)
    }
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!createOrganization || !setActive || busy || !name.trim()) return
    setBusy(true)
    try {
      const created = await createOrganization({ name: name.trim() })
      setCreateOpen(false)
      setName("")
      try {
        await setActive({ organization: created.id })
      } catch {
        toast.error("Organização criada. Selecione-a no menu para abrir.")
      }
    } catch {
      toast.error("Não foi possível criar a organização.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="ghost" disabled={!isLoaded || busy}
            aria-label={`Trocar de organização. Espaço atual: ${organization?.name ?? "Pessoal"}`}
            className="min-w-0 gap-1.5 px-2">
            {organization ? <Building2 /> : <UserRound />}
            <span className="max-w-24 truncate sm:max-w-40">{organization?.name ?? "Pessoal"}</span>
            <ChevronDown className="size-3 shrink-0" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem className="min-h-9" onSelect={() => void switchTo(null)}>
            <UserRound /><span className="flex-1">Espaço pessoal</span>{!organization && <Check aria-label="Selecionado" />}
          </DropdownMenuItem>
          {userMemberships.data?.map(({ organization: item }) => (
            <DropdownMenuItem key={item.id} className="min-h-9" onSelect={() => void switchTo(item.id)}>
              <Building2 /><span className="min-w-0 flex-1 truncate">{item.name}</span>{item.id === organization?.id && <Check aria-label="Selecionada" />}
            </DropdownMenuItem>
          ))}
          {userMemberships.hasNextPage && (
            <DropdownMenuItem disabled={userMemberships.isFetching} onSelect={(event) => {
              event.preventDefault()
              void userMemberships.fetchNext()
            }}>{userMemberships.isFetching ? "Carregando…" : "Mostrar mais"}</DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="min-h-9" onSelect={() => setCreateOpen(true)}><Plus /> Criar organização</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={createOpen} onOpenChange={(next) => { if (!busy) setCreateOpen(next) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Criar organização</DialogTitle>
            <DialogDescription>Dê um nome ao espaço de arquivos da equipe.</DialogDescription>
          </DialogHeader>
          <form onSubmit={create} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="organization-name">Nome da organização</Label>
              <Input id="organization-name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <DialogFooter><Button disabled={busy || !name.trim()}>{busy ? "Criando…" : "Criar organização"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
