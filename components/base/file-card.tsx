import { formatRelative } from "date-fns"
import { ptBR } from "date-fns/locale"

import { Doc } from "@/convex/_generated/dataModel"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { FileCardActions } from "@/components/base/file-actions"

import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

import { FileKindIcon } from "./file-kind-icon"

export function FileCard({
  file,
}: {
  file: Pick<Doc<"files">, "_id" | "_creationTime" | "name" | "type" | "userId" | "shouldDelete"> & { isFavorited: boolean; url: string | null }
}) {
  const userProfile = useQuery(
    api.users.getUserProfile,
    file.userId ? { userId: file.userId } : "skip"
  )
  return (
    <Card className="min-w-0 gap-2 py-3">
      <CardHeader className="relative min-w-0 px-3 pr-10">
        <CardTitle className="block truncate text-sm font-medium" title={file.name}>
          {file.name}
        </CardTitle>
        <div className="absolute -top-1 right-2">
          <FileCardActions
            isFavorited={file.isFavorited}
            file={file}
          />
        </div>
      </CardHeader>
      <CardContent className="flex min-w-0 items-center justify-center px-3 py-1">
        <FileKindIcon name={file.name} url={file.url} type={file.type} className="w-full h-32" />
      </CardContent>
      <CardFooter className="flex min-w-0 flex-col items-start gap-1 px-3">
        <div className="flex w-full min-w-0 items-center gap-2 text-xs text-muted-foreground">
          <Avatar className="size-6 shrink-0">
            <AvatarImage src={userProfile?.image} />
            <AvatarFallback>CN</AvatarFallback>
          </Avatar>
          <span className="min-w-0 truncate">{userProfile?.name}</span>
        </div>
        <div className="text-xs text-muted-foreground">
          Carregado {formatRelative(new Date(file._creationTime), new Date(), {
            locale: ptBR,
          })}
        </div>
      </CardFooter>
    </Card>
  )
}
