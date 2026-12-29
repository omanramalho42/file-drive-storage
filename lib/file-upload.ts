import type { Doc, Id } from "@/convex/_generated/dataModel"

type FileType = Doc<"files">["type"]
type FileFormat = { type: FileType; contentType: string }

const formats = new Map<string, FileFormat>([
  [".drawio", { type: "doc", contentType: "application/octet-stream" }],
  [".pdf", { type: "pdf", contentType: "application/pdf" }],
  [".mp4", { type: "video", contentType: "video/mp4" }],
  [".mp3", { type: "audio", contentType: "audio/mpeg" }],
  [".m4a", { type: "audio", contentType: "audio/mp4" }],
  [".aac", { type: "audio", contentType: "audio/aac" }],
  [".wav", { type: "audio", contentType: "audio/wav" }],
  [".flac", { type: "audio", contentType: "audio/flac" }],
  [".ogg", { type: "audio", contentType: "audio/ogg" }],
  [".opus", { type: "audio", contentType: "audio/ogg" }],
  [".txt", { type: "text", contentType: "text/plain" }],
  [".png", { type: "image", contentType: "image/png" }],
  [".jpg", { type: "image", contentType: "image/jpeg" }],
  [".jpeg", { type: "image", contentType: "image/jpeg" }],
  [".svg", { type: "image", contentType: "image/svg+xml" }],
  [".html", { type: "text", contentType: "application/octet-stream" }],
  [".htm", { type: "text", contentType: "application/octet-stream" }],
  [".js", { type: "text", contentType: "application/octet-stream" }],
  [".css", { type: "text", contentType: "application/octet-stream" }],
  [".csv", { type: "csv", contentType: "text/csv" }],
  [".doc", { type: "doc", contentType: "application/msword" }],
  [".docx", {
    type: "doc",
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  }],
])

export function getFileFormat(file: Pick<File, "name" | "type">): FileFormat {
  const extension = file.name.match(/\.[^.]+$/)?.[0].toLowerCase()
  const format = extension && formats.get(extension)
  if (format) return format

  const mime = file.type.toLowerCase()
  if (mime.startsWith("image/")) return { type: "image", contentType: mime }
  if (mime.startsWith("video/")) return { type: "video", contentType: mime }
  if (mime.startsWith("audio/")) return { type: "audio", contentType: mime }
  if (mime === "application/pdf") return { type: "pdf", contentType: mime }
  if (mime === "text/csv") return { type: "csv", contentType: mime }
  if (mime === "text/plain") return { type: "text", contentType: mime }
  return { type: "text", contentType: "application/octet-stream" }
}

export async function uploadFileToStorage(
  url: string,
  file: File,
  contentType: string
): Promise<Id<"_storage">> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": contentType },
    body: file,
  })

  if (!response.ok) throw new Error(`Upload failed with HTTP ${response.status}`)

  const { storageId } = await response.json()
  return storageId
}
