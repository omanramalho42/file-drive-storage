export const maxSharedFiles = 30
export const maxShareBytes = 96 * 1024 * 1024
export const shareDurationDays = 7

export function validShareToken(token: string) {
  return /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/.test(token)
}

export function publicSharePath(token: string) {
  return `/compartilhar/${token}`
}

export function safeDownloadName(name: string) {
  const safe = Array.from(name.replace(/[<>:"/\\|?*\p{C}]/gu, "_").trim().replace(/^[. ]+|[. ]+$/g, "")).slice(0, 180).join("")
  return !safe ? "arquivo" : /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(safe) ? `_${safe}` : safe
}

export function attachmentHeader(name: string) {
  const encoded = encodeURIComponent(safeDownloadName(name)).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16)}`)
  return `attachment; filename*=UTF-8''${encoded}`
}
