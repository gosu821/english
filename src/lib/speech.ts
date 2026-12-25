/** Nhận giọng và đọc chữ bằng tính năng có sẵn của trình duyệt. */
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: any) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
const Ctor = (): (new () => Recognition) | undefined => (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition

export const canRecognize = () => Boolean(Ctor())

export type HearError = 'denied' | 'failed'

/** Ghép các đoạn nghe được. Chrome trên Android gửi lại cả câu mỗi lần dài thêm, nên thay chứ không nối. */
export function joinHeard(parts: string[]): string {
  let out = ''
  for (const raw of parts) {
    const p = raw.trim()
    if (!p) continue
    out = !out || `${p} `.toLowerCase().startsWith(`${out} `.toLowerCase()) ? p : `${out} ${p}`
  }
  return out
}

/** Nghe đến khi gọi `stop()`. Trả chữ nghe được, hoặc lỗi. */
export function listen(onText: (text: string) => void, onDone: (text: string, error?: HearError) => void) {
  const rec = new (Ctor()!)()
  rec.lang = 'en-US'
  rec.interimResults = true
  rec.continuous = true
  let text = ''
  let error: HearError | undefined
  rec.onresult = (e) => {
    text = joinHeard(Array.from(e.results as ArrayLike<ArrayLike<{ transcript: string }>>, (r) => r[0].transcript))
    onText(text)
  }
  rec.onerror = (e) => {
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') error = 'denied'
    else if (e.error !== 'no-speech' && e.error !== 'aborted') error = 'failed'
  }
  rec.onend = () => onDone(text, error)
  rec.start()
  return { stop: () => rec.stop(), abort: () => { rec.onend = null; rec.abort() } }
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const us = speechSynthesis.getVoices().filter((v) => v.lang.replace('_', '-') === 'en-US')
  return us.find((v) => /natural|google|premium|enhanced|samantha|ava/i.test(v.name)) ?? us[0]
}

export function speak(text: string, rate: number, onEnd: () => void) {
  if (!('speechSynthesis' in window)) return onEnd()
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'en-US'
  u.rate = rate
  const v = pickVoice()
  if (v) u.voice = v
  u.onend = onEnd
  u.onerror = onEnd
  speechSynthesis.speak(u)
}
export const stopSpeaking = () => 'speechSynthesis' in window && speechSynthesis.cancel()
