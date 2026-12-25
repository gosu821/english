import { getLesson } from '../data'
import * as ai from './ai'
import { AiError, aiStore, isReady, type AiErrorKind, type ChatMessage } from './ai'
import { FREE_AI, freeStore, scriptedReply, scriptedTips } from './partner'
import { FEEDBACK, opening, systemPrompt, type Mode } from './prompts'
import { createStore } from './store'

export interface ChatState {
  mode: Mode | null
  messages: ChatMessage[]
  /** Chữ AI đang trả dần. */
  partial: string
  phase: 'idle' | 'thinking' | 'ending'
  error: { kind: AiErrorKind; detail: string } | null
  tips: string[] | null
  /** Câu vừa rồi là câu mẫu trong máy, không phải AI. */
  canned: boolean
}
const blank: ChatState = { mode: null, messages: [], partial: '', phase: 'idle', error: null, tips: null, canned: false }

/** Chỉ nằm trong bộ nhớ: đóng web là hết. */
export const chatStore = createStore<ChatState>(null, blank)
const patch = (p: Partial<ChatState>) => chatStore.set((s) => ({ ...s, ...p }))

let running: AbortController | null = null

const lessonOf = (mode: Mode) => (mode.kind === 'retell' ? getLesson(mode.lesson) : undefined)

export function startChat(mode: Mode) {
  running?.abort()
  running = null
  chatStore.set({ ...blank, mode, messages: [{ role: 'assistant', content: opening(mode, lessonOf(mode)) }] })
}
export function leaveChat() {
  running?.abort()
  running = null
  chatStore.set(blank)
}

const FREE_TIMEOUT = 20_000

/** Chưa có API: thử AI miễn phí. Trả null nếu tắt, mất mạng, bận hoặc quá lâu. */
async function askFree(messages: ChatMessage[], onText: (t: string) => void, ctl: AbortController): Promise<string | null> {
  if (!freeStore.get() || !navigator.onLine) return null
  const limit = new AbortController()
  const stop = () => limit.abort()
  const timer = setTimeout(stop, FREE_TIMEOUT)
  ctl.signal.addEventListener('abort', stop)
  try {
    return await ai.chat(FREE_AI, messages, onText, limit.signal)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    ctl.signal.removeEventListener('abort', stop)
  }
}

async function ask(extra: ChatMessage[], onText?: (t: string) => void): Promise<string | null> {
  const { mode, messages } = chatStore.get()
  const lesson = lessonOf(mode!)
  const system = systemPrompt(mode!, lesson)
  const ctl = (running = new AbortController())
  const show = (t: string) => running === ctl && onText?.(t)
  try {
    if (isReady(aiStore.get())) {
      const text = await ai.chat(aiStore.get(), [system, ...messages, ...extra], show, ctl.signal)
      return running === ctl ? text : null
    }
    // Dịch vụ công khai là bên thứ ba, nên chỉ gửi vài lượt gần nhất.
    const free = await askFree([system, ...messages.slice(-8), ...extra], show, ctl)
    if (running !== ctl) return null
    patch({ canned: free === null })
    if (free !== null) return free
    if (extra.length) return scriptedTips(messages, lesson).join('\n')
    return scriptedReply(mode!, userTurns(chatStore.get()), messages.at(-1)!.content, lesson)
  } catch (e) {
    if (running !== ctl) return null
    const err = e instanceof AiError ? e : new AiError('other')
    patch({ phase: 'idle', partial: '', error: { kind: err.kind, detail: err.detail } })
    return null
  } finally {
    if (running === ctl) running = null
  }
}

async function reply(): Promise<string | null> {
  patch({ phase: 'thinking', error: null, partial: '' })
  const text = await ask([], (t) => patch({ partial: t }))
  if (text !== null) chatStore.set((s) => ({ ...s, phase: 'idle', partial: '', messages: [...s.messages, { role: 'assistant', content: text }] }))
  return text
}

/** Gửi câu của người học. Trả lời của AI, hoặc null nếu lỗi hay bị hủy. */
export async function send(text: string): Promise<string | null> {
  if (chatStore.get().phase !== 'idle') return null
  chatStore.set((s) => ({ ...s, messages: [...s.messages, { role: 'user', content: text }] }))
  return reply()
}

export async function retry(): Promise<string | null> {
  const s = chatStore.get()
  if (s.phase !== 'idle') return null
  if (s.messages.at(-1)?.role === 'user') return reply()
  await endChat()
  return null
}

export async function endChat() {
  patch({ phase: 'ending', error: null })
  const text = await ask([FEEDBACK])
  if (text === null) return
  const tips = text.split('\n').map((l) => l.replace(/^[\s\-*•]*(\d+[.)]\s*)?/, '').replace(/\*\*/g, '').trim()).filter(Boolean)
  patch({ phase: 'idle', tips })
}

export const userTurns = (s: ChatState) => s.messages.filter((m) => m.role === 'user').length
