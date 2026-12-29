"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import type { Id } from "@/convex/_generated/dataModel"

interface SelectedFolderContextValue {
  selectedFolderId: Id<"folders"> | null
  setSelectedFolderId: (id: Id<"folders"> | null) => void
}

const SelectedFolderContext = createContext<SelectedFolderContextValue | null>(null)

export function SelectedFolderProvider({ children }: { children: ReactNode }) {
  const [selectedFolderId, setSelectedFolderId] = useState<Id<"folders"> | null>(null)

  return (
    <SelectedFolderContext.Provider value={{ selectedFolderId, setSelectedFolderId }}>
      {children}
    </SelectedFolderContext.Provider>
  )
}

export function useSelectedFolder() {
  const ctx = useContext(SelectedFolderContext)
  if (!ctx) {
    throw new Error("useSelectedFolder must be used within a SelectedFolderProvider")
  }
  return ctx
}
