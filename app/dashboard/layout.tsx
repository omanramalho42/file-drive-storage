"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { IconSidebar } from "@/components/kb/icon-sidebar"
import { Header } from "@/components/kb/header"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const isFolderBrowser = usePathname() === "/dashboard"

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-background">
      <aside className="hidden w-14 shrink-0 border-r md:flex">
        <IconSidebar />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Dialog open={open} onOpenChange={setOpen}>
          <Header />
          <DialogContent className="top-0 left-0 flex h-dvh max-h-dvh w-[min(88vw,19rem)] max-w-none translate-x-0 translate-y-0 flex-col overflow-y-auto rounded-none bg-sidebar pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-none">
            <DialogTitle className="pr-10">File Drive</DialogTitle>
            <DialogDescription className="sr-only">Navegação principal do Drive.</DialogDescription>
            <IconSidebar expanded onNavigate={() => setOpen(false)} />
          </DialogContent>
        </Dialog>
        <main className={isFolderBrowser ? "flex min-h-0 flex-1 flex-col overflow-hidden" : "min-h-0 flex-1 overflow-y-auto p-4"}>
          {children}
        </main>
      </div>
    </div>
  )
}
