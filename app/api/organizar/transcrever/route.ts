import { auth } from "@clerk/nextjs/server"
import { isVoiceFile, maxVoiceBytes } from "@/lib/voice-command"

export async function POST(request: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: "Entre para enviar um comando de voz." }, { status: 401 })

  const key = process.env.OPENAI_API_KEY
  if (!key) return Response.json({ error: "A chave OpenAI do assistente ainda precisa ser configurada." }, { status: 503 })

  const contentType = request.headers.get("content-type") ?? ""
  if (!request.body || !contentType.startsWith("multipart/form-data;")) {
    return Response.json({ error: "Envie um arquivo de áudio." }, { status: 400 })
  }

  let bytes = 0
  let form: FormData
  const requestLimit = maxVoiceBytes + 16 * 1024
  try {
    const limitedBody = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        bytes += chunk.byteLength
        if (bytes > requestLimit) throw new Error("Áudio grande demais")
        controller.enqueue(chunk)
      },
    }))
    form = await new Response(limitedBody, { headers: { "Content-Type": contentType } }).formData()
  } catch {
    return Response.json({ error: bytes > requestLimit ? "O áudio deve ter até 4 MB." : "Não foi possível ler o áudio." },
      { status: bytes > requestLimit ? 413 : 400 })
  }

  const file = form.get("audio")
  if (!(file instanceof File) || !isVoiceFile(file)) {
    return Response.json({ error: "Envie um formato de áudio compatível com até 4 MB." }, { status: 400 })
  }

  const input = new FormData()
  input.set("file", file)
  input.set("model", process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-transcribe")
  try {
    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body: input,
      signal: AbortSignal.timeout(35_000),
    })
    if (!response.ok) return Response.json({ error: "A transcrição está indisponível. Tente novamente." }, { status: 502 })
    const { text } = await response.json()
    if (typeof text !== "string" || !text.trim()) {
      return Response.json({ error: "Não identifiquei fala nesse áudio. Grave um novo comando ou digite o pedido." }, { status: 422 })
    }
    if (text.trim().length > 1500) {
      return Response.json({ error: "O comando transcrito é longo demais. Grave um pedido mais curto." }, { status: 422 })
    }
    return Response.json({ text: text.trim() })
  } catch {
    return Response.json({ error: "Não foi possível transcrever o áudio. Tente novamente." }, { status: 502 })
  }
}
