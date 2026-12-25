import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AiError, chat, checkBaseUrl, listModels, normalizeBaseUrl, transcribe, type AiSettings } from './ai'

const cfg: AiSettings = { baseUrl: 'https://api.example.com/v1', apiKey: 'k', model: 'm', sttModel: 's' }
const msgs = [{ role: 'user' as const, content: 'hi' }]
const fetchMock = vi.fn()
beforeEach(() => vi.stubGlobal('fetch', fetchMock))
afterEach(() => fetchMock.mockReset())

const stream = (...chunks: string[]) => {
  const enc = new TextEncoder()
  return new Response(
    new ReadableStream({ start(c) { chunks.forEach((x) => c.enqueue(enc.encode(x))); c.close() } }),
    { headers: { 'content-type': 'text/event-stream' } },
  )
}
const kindOf = async (res: Response | Error) => {
  if (res instanceof Error) fetchMock.mockRejectedValue(res)
  else fetchMock.mockResolvedValue(res)
  const e = await chat(cfg, msgs).catch((x) => x)
  expect(e).toBeInstanceOf(AiError)
  return e.kind
}

describe('base URL', () => {
  it('bỏ phần thừa', () => {
    for (const u of [' https://a.com/v1/ ', 'https://a.com/v1//', 'https://a.com/v1/chat/completions', 'https://a.com/v1/chat/completions/'])
      expect(normalizeBaseUrl(u)).toBe('https://a.com/v1')
  })
  it('báo địa chỉ sai và http trên trang https', () => {
    expect(checkBaseUrl('abc', 'https:')).toBe('invalid')
    expect(checkBaseUrl('ftp://a.com', 'https:')).toBe('invalid')
    expect(checkBaseUrl('http://a.com/v1', 'https:')).toBe('insecure')
    expect(checkBaseUrl('http://localhost:11434/v1', 'https:')).toBe('ok')
    expect(checkBaseUrl('http://a.com/v1', 'http:')).toBe('ok')
    expect(checkBaseUrl('https://a.com/v1', 'https:')).toBe('ok')
  })
})

describe('chat', () => {
  it('ghép chữ trả dần, kể cả khi dòng bị cắt giữa chừng', async () => {
    fetchMock.mockResolvedValue(stream(
      'data: {"choices":[{"delta":{"content":"Hel', 'lo"}}]}\r\n\r\n: ping\n', 'data: {"choices":[{"delta":{"content":" you"}}]}\n\ndata: {"choices":[]}\n\ndata: [DONE]\n\n'))
    const seen: string[] = []
    expect(await chat(cfg, msgs, (t) => seen.push(t))).toBe('Hello you')
    expect(seen).toEqual(['Hello', 'Hello you'])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.example.com/v1/chat/completions')
    expect(init.headers.Authorization).toBe('Bearer k')
    expect(JSON.parse(init.body)).toMatchObject({ model: 'm', stream: true, messages: msgs })
  })
  it('đọc dòng cuối không có xuống dòng', async () => {
    fetchMock.mockResolvedValue(stream('data: {"choices":[{"delta":{"content":"Bye"}}]}'))
    expect(await chat(cfg, msgs)).toBe('Bye')
  })
  it('đọc được JSON thường', async () => {
    fetchMock.mockResolvedValue(Response.json({ choices: [{ message: { content: 'Hi!' } }] }))
    expect(await chat(cfg, msgs)).toBe('Hi!')
  })
  it('ẩn phần suy nghĩ của model', async () => {
    fetchMock.mockResolvedValue(stream('data: {"choices":[{"delta":{"content":"<think>hmm"}}]}\n', 'data: {"choices":[{"delta":{"content":"</think>Hi"}}]}\n'))
    const seen: string[] = []
    expect(await chat(cfg, msgs, (t) => seen.push(t))).toBe('Hi')
    expect(seen.join('')).not.toContain('hmm')
  })
  it('không gửi key khi để trống', async () => {
    fetchMock.mockResolvedValue(Response.json({ choices: [{ message: { content: 'x' } }] }))
    await chat({ ...cfg, apiKey: '' }, msgs)
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty('Authorization')
  })
  it('phân loại lỗi', async () => {
    const err = (status: number, message = '') => Response.json({ error: { message } }, { status })
    expect(await kindOf(err(401))).toBe('auth')
    expect(await kindOf(err(403))).toBe('auth')
    expect(await kindOf(err(404))).toBe('address')
    expect(await kindOf(err(404, 'The model `x` does not exist'))).toBe('model')
    expect(await kindOf(err(400, 'invalid model'))).toBe('model')
    expect(await kindOf(err(429))).toBe('quota')
    expect(await kindOf(err(402))).toBe('quota')
    expect(await kindOf(err(503))).toBe('server')
    expect(await kindOf(err(400, 'bad'))).toBe('other')
    expect(await kindOf(new TypeError('Failed to fetch'))).toBe('network')
    expect(await kindOf(stream('data: [DONE]\n'))).toBe('empty')
    expect(await kindOf(new Response('<html>hi</html>', { headers: { 'content-type': 'text/html' } }))).toBe('address')
  })
  it('lỗi nằm trong luồng trả dần', async () => {
    expect(await kindOf(stream('data: {"error":{"message":"overloaded"}}\n\n'))).toBe('server')
  })
  it('người học bấm dừng thì không báo là lỗi mạng', async () => {
    fetchMock.mockRejectedValue(new DOMException('x', 'AbortError'))
    await expect(chat(cfg, msgs)).rejects.toMatchObject({ name: 'AbortError' })
  })
})

it('gửi thu âm để nhận chữ', async () => {
  fetchMock.mockResolvedValue(Response.json({ text: ' hello ' }))
  expect(await transcribe(cfg, new Blob(['x'], { type: 'audio/mp4' }))).toBe('hello')
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe('https://api.example.com/v1/audio/transcriptions')
  expect(init.body.get('model')).toBe('s')
  expect((init.body.get('file') as File).name).toBe('speech.mp4')
})

describe('danh sách model', () => {
  it('gọi GET /models kèm key, sắp xếp, bỏ trùng', async () => {
    fetchMock.mockResolvedValue(Response.json({ data: [{ id: 'b' }, { id: 'a' }, { id: 'b' }, {}] }))
    expect(await listModels(cfg)).toEqual(['a', 'b'])
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.example.com/v1/models')
    expect(init.method).toBe('GET')
    expect(init.headers.Authorization).toBe('Bearer k')
  })
  it('đọc được các kiểu trả về khác', async () => {
    fetchMock.mockResolvedValue(Response.json({ models: [{ name: 'llama' }] }))
    expect(await listModels(cfg)).toEqual(['llama'])
    fetchMock.mockResolvedValue(Response.json(['x', 'y']))
    expect(await listModels(cfg)).toEqual(['x', 'y'])
  })
  it('báo lỗi khi sai key, không phải JSON, hoặc trống', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 401 }))
    await expect(listModels(cfg)).rejects.toMatchObject({ kind: 'auth' })
    fetchMock.mockResolvedValue(new Response('<html>'))
    await expect(listModels(cfg)).rejects.toMatchObject({ kind: 'address' })
    fetchMock.mockResolvedValue(Response.json({ data: [] }))
    await expect(listModels(cfg)).rejects.toMatchObject({ kind: 'empty' })
  })
})
