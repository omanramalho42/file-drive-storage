import { Zip, ZipPassThrough } from "fflate"
import { safeDownloadName } from "./share"

function uniqueArchiveNames(names: string[]) {
  const taken = new Set<string>()
  return names.map((value) => {
    const filename = safeDownloadName(value)
    const dot = filename.lastIndexOf(".")
    const base = dot > 0 ? filename.slice(0, dot) : filename
    const extension = dot > 0 ? filename.slice(dot) : ""
    let name = filename
    for (let n = 2; taken.has(name.normalize("NFC").toLowerCase()); n++) {
      name = `${base} (${n})${extension}`
    }
    taken.add(name.normalize("NFC").toLowerCase())
    return name
  })
}

async function* readChunks(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader()
  let finished = false
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) {
        finished = true
        break
      }
      yield value
    }
  } finally {
    if (!finished) await reader.cancel()
    reader.releaseLock()
  }
}

export async function* zipChunks(names: string[], entryBody: (index: number) => Promise<ReadableStream<Uint8Array>>) {
  let output: Uint8Array[] = []
  const zip = new Zip((error, chunk) => {
    if (error) throw error
    if (chunk.length) output.push(chunk)
  })
  for (const [index, name] of uniqueArchiveNames(names).entries()) {
    const source = await entryBody(index)
    const entry = new ZipPassThrough(name)
    zip.add(entry)
    yield* output
    output = []
    for await (const chunk of readChunks(source)) {
      entry.push(chunk)
      yield* output
      output = []
    }
    entry.push(new Uint8Array(), true)
    yield* output
    output = []
  }
  zip.end()
  yield* output
}

export function downloadStream(
  body: ReadableStream<Uint8Array> | AsyncGenerator<Uint8Array>,
  onComplete: () => Promise<unknown>,
) {
  const iterator = body instanceof ReadableStream ? readChunks(body) : body
  let cancelled = false
  return new ReadableStream<Uint8Array>({
    async pull(stream) {
      const next = await iterator.next()
      if (cancelled) return
      if (next.done) {
        await onComplete()
        if (!cancelled) stream.close()
      } else {
        stream.enqueue(next.value)
      }
    },
    async cancel() {
      cancelled = true
      await iterator.return(undefined)
    },
  })
}
