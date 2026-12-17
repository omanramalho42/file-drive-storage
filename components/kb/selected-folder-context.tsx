"use client"

import { createContext, useContext, useState, type ReactNode } from "react"

interface SelectedFolderContextValue {
  selectedFolderId: string | null
  setSelectedFolderId: (id: string | null) => void
}

const SelectedFolderContext = createContext<SelectedFolderContextValue | null>(null)

export function SelectedFolderProvider({ children }: { children: ReactNode }) {
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null)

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
