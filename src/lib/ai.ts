import { createStore } from './store'

export interface AiSettings {
  baseUrl: string
  apiKey: string
  model: string
  sttModel: string
}
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}
export type AiErrorKind = 'auth' | 'address' | 'model' | 'quota' | 'server' | 'network' | 'empty' | 'other'

export class AiError extends Error {
  constructor(public kind: AiErrorKind, public detail = '') {
    super(kind)
  }
}

export const ERROR_TEXT: Record<AiErrorKind, string> = {
  auth: 'API key sai hoặc không có quyền. Kiểm tra lại key.',
  address: 'Không thấy API ở địa chỉ này. Kiểm tra lại Base URL, thường kết thúc bằng /v1.',
  model: 'API không nhận model này. Kiểm tra lại tên model.',
  quota: 'Tài khoản API đã hết hạn mức, hoặc gọi quá nhanh. Đợi một lát rồi thử lại.',
  server: 'Máy chủ API đang lỗi. Đợi một lát rồi thử lại.',
  network: 'Không kết nối được. Có thể mất mạng, sai địa chỉ, hoặc API này chặn gọi thẳng từ trang web (CORS).',
  empty: 'AI không trả lời gì. Thử gửi lại.',
  other: 'API báo lỗi.',
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '').replace(/\/+$/, '')
}

export function checkBaseUrl(url: string, pageProtocol: string): 'ok' | 'invalid' | 'insecure' {
  let u: URL
  try {
    u = new URL(normalizeBaseUrl(url))
  } catch {
    return 'invalid'
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return 'invalid'
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)
  return u.protocol === 'http:' && pageProtocol === 'https:' && !local ? 'insecure' : 'ok'
}

async function request(cfg: AiSettings, path: string, init: { method?: 'GET' | 'POST'; body?: BodyInit; headers?: Record<string, string>; signal?: AbortSignal }) {
  const headers: Record<string, string> = { ...init.headers }
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
  let res: Response
  try {
    res = await fetch(normalizeBaseUrl(cfg.baseUrl) + path, { method: init.method ?? 'POST', body: init.body, headers, signal: init.signal })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new AiError('network')
  }
  if (res.ok) return res
  const text = await res.text().catch(() => '')
  let detail = ''
  try {
    const j = JSON.parse(text)
    detail = String(j.error?.message ?? j.message ?? '')
  } catch {
    // Thân lỗi không phải JSON thì bỏ qua.
  }
  const s = res.status
  const kind: AiErrorKind =
    s === 401 || s === 403 ? 'auth'
    : s === 402 || s === 429 ? 'quota'
    : (s === 400 || s === 404 || s === 422) && /model/i.test(detail) ? 'model'
    : s === 404 || s === 405 ? 'address'
    : s >= 500 ? 'server'
    : 'other'
  throw new AiError(kind, detail.slice(0, 200))
}

const visible = (text: string) => text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trimStart()

/** Gọi AI kiểu OpenAI. `onText` nhận toàn bộ chữ có đến lúc đó. */
export async function chat(cfg: AiSettings, messages: ChatMessage[], onText?: (text: string) => void, signal?: AbortSignal): Promise<string> {
  const res = await request(cfg, '/chat/completions', {
    body: JSON.stringify({ model: cfg.model, messages, stream: true }),
    headers: { 'Content-Type': 'application/json' },
    signal,
  })
  const type = res.headers.get('content-type') ?? ''
  if (type.includes('text/html')) throw new AiError('address')

  let raw = ''
  if (type.includes('application/json')) {
    const j = await res.json().catch(() => null)
    raw = j?.choices?.[0]?.message?.content ?? ''
    if (raw) onText?.(visible(raw))
  } else {
    const line = (l: string) => {
      if (!l.startsWith('data:')) return
      const data = l.slice(5).trim()
      if (!data || data === '[DONE]') return
      let j: any
      try {
        j = JSON.parse(data)
      } catch {
        return
      }
      if (j.error) throw new AiError('server', String(j.error.message ?? '').slice(0, 200))
      const piece = j.choices?.[0]?.delta?.content
      if (!piece) return
      raw += piece
      const shown = visible(raw)
      if (shown) onText?.(shown)
    }
    const reader = res.body!.getReader()
    const dec = new TextDecoder()
    let buf = ''
    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split(/\r?\n/)
        buf = lines.pop()!
        lines.forEach(line)
      }
      line(buf)
    } catch (e) {
      if (e instanceof AiError || (e as Error).name === 'AbortError') throw e
      throw new AiError('network')
    }
  }
  const out = visible(raw).trim()
  if (!out) throw new AiError('empty')
  return out
}

export async function transcribe(cfg: AiSettings, audio: Blob, signal?: AbortSignal): Promise<string> {
  const ext = audio.type.includes('mp4') ? 'mp4' : audio.type.includes('ogg') ? 'ogg' : 'webm'
  const body = new FormData()
  body.append('file', new File([audio], `speech.${ext}`, { type: audio.type }))
  body.append('model', cfg.sttModel)
  body.append('language', 'en')
  const res = await request(cfg, '/audio/transcriptions', { body, signal })
  const j = await res.json().catch(() => null)
  return String(j?.text ?? '').trim()
}

/** Danh sách model mà API có (`GET {base}/models`). */
export async function listModels(cfg: Pick<AiSettings, 'baseUrl' | 'apiKey'>, signal?: AbortSignal): Promise<string[]> {
  const res = await request({ ...emptySettings, ...cfg }, '/models', { method: 'GET', signal })
  const j: any = await res.json().catch(() => null)
  const list: unknown = Array.isArray(j) ? j : (j?.data ?? j?.models)
  if (!Array.isArray(list)) throw new AiError('address')
  const ids = list.map((m: any) => (typeof m === 'string' ? m : (m?.id ?? m?.name))).filter((id): id is string => typeof id === 'string' && id !== '')
  if (!ids.length) throw new AiError('empty')
  return [...new Set(ids)].sort((a, b) => a.localeCompare(b))
}

export const emptySettings: AiSettings = { baseUrl: '', apiKey: '', model: '', sttModel: '' }

export const aiStore = createStore<AiSettings>('ai-settings', emptySettings, (raw) => {
  const r = (raw ?? {}) as Record<string, unknown>
  const s = (k: string) => (typeof r[k] === 'string' ? (r[k] as string) : '')
  return { baseUrl: s('baseUrl'), apiKey: s('apiKey'), model: s('model'), sttModel: s('sttModel') }
})

export const isReady = (s: AiSettings) => Boolean(s.baseUrl && s.model)
