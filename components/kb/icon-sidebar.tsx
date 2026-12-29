"use client"

import { FileIcon, FolderTree, StarIcon, Trash2 } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"

const items = [
  { label: "Pastas", icon: FolderTree, href: "/dashboard" },
  { label: "Todos os arquivos", icon: FileIcon, href: "/dashboard/files" },
  { label: "Favoritos", icon: StarIcon, href: "/dashboard/favorites" },
  { label: "Lixeira", icon: Trash2, href: "/dashboard/trash" },
]

export function IconSidebar({ expanded = false, onNavigate }: { expanded?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Navegação principal" className={cn("flex w-full flex-col gap-1", !expanded && "items-center py-4")}>
      {!expanded && <Image src="/file-drive-icon-192.png" width={32} height={32} alt="File Drive" className="mb-3" />}
      {items.map(({ label, icon: Icon, href }) => (
        <Link key={href} href={href} aria-label={label} title={expanded ? undefined : label}
          aria-current={pathname === href ? "page" : undefined} onClick={onNavigate}
          className={cn("flex min-h-11 items-center gap-3 rounded-lg text-sm transition-colors",
            expanded ? "w-full px-3" : "size-10 justify-center",
            pathname === href ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}>
          <Icon aria-hidden="true" className="size-5 shrink-0" />
          {expanded && label}
        </Link>
      ))}
    </nav>
  )
}
