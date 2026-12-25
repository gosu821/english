import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AiError, aiStore, emptySettings } from './ai'
import * as ai from './ai'
import { chatStore, endChat, retry, send, startChat } from './chat'
import { FREE_AI, freeStore } from './partner'

const call = vi.spyOn(ai, 'chat')
beforeEach(() => {
  aiStore.set({ baseUrl: 'https://a.com/v1', apiKey: '', model: 'm', sttModel: '' })
  startChat({ kind: 'retell', lesson: '01' })
})
afterEach(() => call.mockReset())

it('AI mở lời trước, gửi kèm truyện và lịch sử', async () => {
  call.mockResolvedValue('Great! What time was it?')
  await send('He was nervous.')
  const s = chatStore.get()
  expect(s.messages.map((m) => m.role)).toEqual(['assistant', 'user', 'assistant'])
  const sent = call.mock.calls[0][1]
  expect(sent[0].role).toBe('system')
  expect(sent.at(-1)).toEqual({ role: 'user', content: 'He was nervous.' })
})

it('lỗi thì giữ câu đã nói và gửi lại được, không nhân đôi', async () => {
  call.mockRejectedValueOnce(new AiError('network'))
  await send('Hello')
  expect(chatStore.get()).toMatchObject({ phase: 'idle', error: { kind: 'network' } })
  expect(chatStore.get().messages.at(-1)).toEqual({ role: 'user', content: 'Hello' })
  call.mockResolvedValueOnce('Hi!')
  await retry()
  expect(chatStore.get().error).toBeNull()
  expect(chatStore.get().messages.map((m) => m.content).filter((c) => c === 'Hello')).toHaveLength(1)
})

it('kết thúc thì nhận góp ý, tách từng dòng', async () => {
  call.mockResolvedValueOnce('Ok?')
  await send('Hi')
  call.mockResolvedValueOnce('1. Một\n\n- Hai\n**Ba**')
  await endChat()
  expect(chatStore.get().tips).toEqual(['Một', 'Hai', 'Ba'])
})

it('mở cuộc mới giữa chừng thì câu trả lời cũ không lẫn vào', async () => {
  let done!: (s: string) => void
  call.mockImplementationOnce(() => new Promise((r) => (done = r)))
  const p = send('Hi')
  startChat({ kind: 'free' })
  done('late')
  await p
  expect(chatStore.get().messages).toHaveLength(1)
  expect(chatStore.get().phase).toBe('idle')
})

it('chưa có API: thử AI miễn phí, chỉ gửi vài lượt gần nhất', async () => {
  aiStore.set(emptySettings)
  call.mockResolvedValue('Nice! And then?')
  for (let i = 0; i < 6; i++) await send(`turn ${i}`)
  const [cfg, sent] = call.mock.calls.at(-1)!
  expect(cfg).toEqual(FREE_AI)
  expect(sent).toHaveLength(9)
  expect(chatStore.get()).toMatchObject({ canned: false, error: null })
})

it('AI miễn phí bận hoặc treo thì dùng câu mẫu, không báo lỗi', async () => {
  aiStore.set(emptySettings)
  call.mockRejectedValueOnce(new AiError('quota'))
  await send('He woke up late')
  expect(chatStore.get()).toMatchObject({ canned: true, error: null, phase: 'idle' })
  expect(chatStore.get().messages.at(-1)!.content).toContain('?')
  vi.useFakeTimers()
  call.mockImplementationOnce((_c, _m, _t, signal) => new Promise((_r, reject) => signal!.addEventListener('abort', () => reject(new DOMException('', 'AbortError')))))
  const p = send('Then he ran')
  await vi.advanceTimersByTimeAsync(21000)
  await p
  vi.useRealTimers()
  expect(chatStore.get()).toMatchObject({ canned: true, phase: 'idle' })
})

it('tắt AI miễn phí thì không gửi gì ra ngoài', async () => {
  aiStore.set(emptySettings)
  freeStore.set(false)
  await send('Hello there my friend')
  await endChat()
  expect(call).not.toHaveBeenCalled()
  expect(chatStore.get().tips).toHaveLength(3)
  freeStore.set(true)
})
