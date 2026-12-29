"use client"

import { useClerk, useUser } from "@clerk/nextjs"
import { FileText, Link2, LogOut, Settings, UserRound } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function AccountMenu() {
  const { user } = useUser()
  const { signOut } = useClerk()
  if (!user) return null

  const name = user.fullName || user.primaryEmailAddress?.emailAddress || "Minha conta"
  const initials = (user.fullName || name).split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu da conta" className="size-10 rounded-full">
          <Avatar className="size-8">
            <AvatarImage src={user.imageUrl} alt="" />
            <AvatarFallback>{initials || <UserRound aria-hidden="true" className="size-4" />}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="px-2 py-2">
          <p className="truncate text-sm font-semibold">{name}</p>
          {user.fullName && <p className="truncate text-xs font-normal text-muted-foreground">{user.primaryEmailAddress?.emailAddress}</p>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="min-h-10"><Link href="/dashboard/configuracoes"><Settings /> Configurações da conta</Link></DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-10"><Link href="/dashboard/configuracoes#compartilhamentos"><Link2 /> Links compartilhados</Link></DropdownMenuItem>
        <DropdownMenuItem asChild className="min-h-10"><Link href="/termos"><FileText /> Termos de Serviço</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="min-h-10" variant="destructive" onSelect={() => void signOut({ redirectUrl: "/" }).catch(() => {
          toast.error("Não foi possível sair da conta.")
        })}><LogOut /> Sair</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
