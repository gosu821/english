import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AiError, aiStore } from './ai'
import * as ai from './ai'
import { chatStore, endChat, retry, send, startChat } from './chat'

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
