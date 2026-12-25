import { useCallback, useEffect, useRef, useState } from 'react'

export interface Clip {
  url: string
  blob: Blob
  seconds: number
}
export type MicError = 'denied' | 'missing'
export const MIC_TEXT: Record<MicError, string> = {
  denied: 'Web chưa được dùng micro. Mở cài đặt của trình duyệt, cho phép micro với trang này, rồi thử lại.',
  missing: 'Không dùng được micro trên máy này. Kiểm tra micro, hoặc mở web bằng Chrome hay Safari.',
}

/** Thu âm tạm. Rời màn hình hoặc thu lại là bản cũ bị xóa. */
export function useRecorder(onClip?: (clip: Clip) => void) {
  const [recording, setRecording] = useState(false)
  const [clip, setClip] = useState<Clip | null>(null)
  const [error, setError] = useState<MicError | null>(null)
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const live = useRef<{ rec?: MediaRecorder; stream?: MediaStream; ctx?: AudioContext; url?: string; gone: boolean; busy: boolean }>({ gone: false, busy: false })
  const cb = useRef(onClip)
  cb.current = onClip

  const release = useCallback(() => {
    const l = live.current
    l.stream?.getTracks().forEach((t) => t.stop())
    void l.ctx?.close().catch(() => {})
    l.stream = l.ctx = l.rec = undefined
    if (!l.gone) setAnalyser(null)
  }, [])

  const clear = useCallback(() => {
    if (live.current.url) URL.revokeObjectURL(live.current.url)
    live.current.url = undefined
    setClip(null)
  }, [])

  const start = useCallback(async () => {
    const l = live.current
    if (l.busy || l.rec) return
    l.busy = true
    clear()
    setError(null)
    try {
      if (!navigator.mediaDevices || !window.MediaRecorder) throw new Error('missing')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (l.gone) return stream.getTracks().forEach((t) => t.stop())
      l.stream = stream
      l.ctx = new AudioContext()
      const node = l.ctx.createAnalyser()
      node.fftSize = 256
      l.ctx.createMediaStreamSource(stream).connect(node)
      const rec = new MediaRecorder(stream)
      const chunks: Blob[] = []
      const began = Date.now()
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.onstop = () => {
        const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' })
        release()
        if (l.gone) return
        setRecording(false)
        if (!blob.size) return
        const c = { url: URL.createObjectURL(blob), blob, seconds: (Date.now() - began) / 1000 }
        l.url = c.url
        setClip(c)
        cb.current?.(c)
      }
      l.rec = rec
      rec.start()
      setAnalyser(node)
      setRecording(true)
    } catch (e) {
      release()
      setError((e as Error).name === 'NotAllowedError' ? 'denied' : 'missing')
    } finally {
      l.busy = false
    }
  }, [clear, release])

  const stop = useCallback(() => {
    if (live.current.rec?.state === 'recording') live.current.rec.stop()
  }, [])

  useEffect(() => {
    const l = live.current
    l.gone = false
    return () => {
      l.gone = true
      if (l.rec?.state === 'recording') l.rec.stop()
      release()
      if (l.url) URL.revokeObjectURL(l.url)
    }
  }, [release])

  return { recording, clip, error, analyser, start, stop, clear }
}
