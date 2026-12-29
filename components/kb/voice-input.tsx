"use client"

import { AudioLines, Mic, Square, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { isVoiceFile, maxVoiceSeconds, voiceAccept } from "@/lib/voice-command"

export function VoiceInput({ clip, onClip, onError, disabled }: {
  clip: File | null
  onClip: (file: File | null) => void
  onError: (error: string) => void
  disabled: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const recording = useRef<MediaRecorder>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const active = useRef(false)
  const [status, setStatus] = useState<"idle" | "opening" | "recording">("idle")

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      clearTimeout(timer.current)
      const recorder = recording.current
      if (recorder) {
        recorder.onstop = null
        recorder.onerror = null
        if (recorder.state !== "inactive") recorder.stop()
        recorder.stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  function select(file: File) {
    if (!isVoiceFile(file)) {
      onError("Escolha um áudio compatível de até 4 MB.")
      return
    }
    onError("")
    onClip(file)
  }

  function stop() {
    const recorder = recording.current
    if (recorder?.state === "recording") recorder.stop()
  }

  async function start() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("Neste navegador, use a opção de anexar um áudio.")
      return
    }
    setStatus("opening")
    onError("")
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!active.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }

      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type))
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType, audioBitsPerSecond: 64000 } : { audioBitsPerSecond: 64000 })
      const chunks: Blob[] = []
      recording.current = recorder
      function release() {
        clearTimeout(timer.current)
        recorder.stream.getTracks().forEach((track) => track.stop())
        recording.current = null
        if (active.current) setStatus("idle")
      }
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data) }
      recorder.onstop = () => {
        release()
        if (!active.current) return
        const type = recorder.mimeType || chunks[0]?.type || "audio/webm"
        const extension = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm"
        select(new File(chunks, `Comando de voz.${extension}`, { type }))
      }
      recorder.onerror = () => {
        recorder.onstop = null
        release()
        if (active.current) onError("A gravação falhou. Tente gravar de novo ou anexar um áudio.")
      }
      recorder.start()
      setStatus("recording")
      timer.current = setTimeout(stop, maxVoiceSeconds * 1000)
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      recording.current = null
      if (active.current) {
        setStatus("idle")
        onError("Não foi possível acessar o microfone. Confira a permissão ou anexe um áudio.")
      }
    }
  }

  return (
    <div className="space-y-2">
      <input ref={input} type="file" accept={voiceAccept} hidden onChange={(event) => {
        const file = event.target.files?.[0]
        if (file) select(file)
        event.target.value = ""
      }} />
      <div className="flex flex-wrap gap-2">
        {status === "recording" ? (
          <Button type="button" size="sm" variant="destructive" onClick={stop}><Square /> Parar gravação</Button>
        ) : (
          <Button type="button" size="sm" variant="outline" disabled={disabled || status === "opening"} onClick={() => void start()}>
            <Mic /> {status === "opening" ? "Aguardando microfone…" : "Gravar comando"}
          </Button>
        )}
        <Button type="button" size="sm" variant="outline" disabled={disabled || status !== "idle"} onClick={() => input.current?.click()}>
          <AudioLines /> Anexar áudio
        </Button>
      </div>
      {status === "recording" && <p role="status" className="text-xs text-destructive">Gravando · até {maxVoiceSeconds} segundos</p>}
      {clip && <VoicePreview file={clip} onRemove={() => onClip(null)} disabled={disabled || status !== "idle"} />}
    </div>
  )
}

export function VoicePreview({ file, onRemove, disabled }: { file: File; onRemove?: () => void; disabled?: boolean }) {
  const player = useRef<HTMLAudioElement>(null)
  useEffect(() => {
    const element = player.current
    if (!element) return
    const url = URL.createObjectURL(file)
    element.src = url
    return () => {
      element.pause()
      element.removeAttribute("src")
      URL.revokeObjectURL(url)
    }
  }, [file])
  return (
    <div className="space-y-1 rounded-lg border bg-background/60 p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-medium">{file.name}</span>
        {onRemove && <Button type="button" variant="ghost" size="icon-sm" aria-label="Remover áudio" disabled={disabled} onClick={onRemove}><X /></Button>}
      </div>
      <audio ref={player} controls preload="metadata" aria-label={`Escutar ${file.name}`} className="w-full min-w-0" />
    </div>
  )
}
