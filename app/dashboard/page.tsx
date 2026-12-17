import { KnowledgeSidebar } from "@/components/kb/knowledge-sidebar"
import { MainContent } from "@/components/kb/main-content"
import { SelectedFolderProvider } from "@/components/kb/selected-folder-context"

export default function HomePage() {
  return (
    <SelectedFolderProvider>
      <div className="flex w-full h-full">
        <KnowledgeSidebar />

        <div className="flex-1 min-w-0">
          <MainContent />
        </div>
      </div>
    </SelectedFolderProvider>
  )
}
