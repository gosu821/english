import { getLesson } from '../data'
import * as ai from './ai'
import { AiError, aiStore, type AiErrorKind, type ChatMessage } from './ai'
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
}
const blank: ChatState = { mode: null, messages: [], partial: '', phase: 'idle', error: null, tips: null }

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

async function ask(extra: ChatMessage[], onText?: (t: string) => void): Promise<string | null> {
  const { mode, messages } = chatStore.get()
  const ctl = (running = new AbortController())
  try {
    const text = await ai.chat(aiStore.get(), [systemPrompt(mode!, lessonOf(mode!)), ...messages, ...extra], (t) => running === ctl && onText?.(t), ctl.signal)
    return running === ctl ? text : null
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
