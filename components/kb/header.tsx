// components/layout/header.tsx
"use client";

import { Menu, Moon, Sun } from "lucide-react";
import { AccountMenu } from "@/components/auth/account-menu";
import Link from "next/link";
import { OrganizationMenu } from "./organization-menu";
import { OrganizeDialog } from "./organize-dialog";
import { DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTheme } from "next-themes";
import { Authenticated, Unauthenticated } from "convex/react";

export function Header() {
  const { theme, setTheme } = useTheme();

  return (
    <header className="flex h-14 w-full shrink-0 items-center justify-between gap-1 border-b bg-background px-2 sm:px-4">
      {/* Lado Esquerdo: Menu Mobile + Logo/Título */}
      <div className="flex items-center gap-3">
        <DialogTrigger asChild>
        <button type="button" aria-label="Abrir navegação do Drive" className="grid size-10 place-items-center rounded-md hover:bg-secondary md:hidden">
          <Menu className="h-6 w-6" />
        </button>
        </DialogTrigger>
        <span className="hidden sm:block font-semibold">Dashboard</span>
      </div>

      {/* Lado Direito: Ações (Clerk + Theme) */}
      <div className="flex items-center gap-2">
        <Authenticated><OrganizationMenu /></Authenticated>
        
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          aria-label="Alternar tema"
          className="size-9 grid place-items-center rounded-md hover:bg-secondary"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <Authenticated>
          <OrganizeDialog />
          <AccountMenu />
        </Authenticated>
        
        <Unauthenticated>
          <Button size="sm" asChild><Link href="/entrar">Entrar</Link></Button>
        </Unauthenticated>
      </div>
    </header>
  );
}
