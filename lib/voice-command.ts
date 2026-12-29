export const maxVoiceBytes = 4 * 1024 * 1024
export const maxVoiceSeconds = 60
export const voiceAccept = ".mp3,.mp4,.mpeg,.mpga,.m4a,.ogg,.wav,.webm,.flac"

export function isVoiceFile(file: File) {
  return file.size > 0 && file.size <= maxVoiceBytes
    && /\.(mp3|mp4|mpeg|mpga|m4a|ogg|wav|webm|flac)$/i.test(file.name)
}
