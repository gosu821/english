import { beforeEach, expect, it, vi } from 'vitest'
import { audioUrl, downloadLesson, isDownloaded, removeLesson } from './offline'

const files = new Map<string, Response>()
const strip = (u: string) => u.split('?')[0]
beforeEach(() => {
  files.clear()
  vi.stubGlobal('caches', {
    open: async () => ({
      put: async (u: string, r: Response) => void files.set(u, r),
      match: async (u: string) => files.get(u),
      delete: async (u: string) => {
        for (const k of [...files.keys()]) if (strip(k) === strip(u)) files.delete(k)
        return true
      },
    }),
  })
})

it('tải đủ 5 file rồi mới tính là đã tải, xóa thì hết', async () => {
  vi.stubGlobal('fetch', async () => new Response('mp3'))
  const seen: number[] = []
  expect(await isDownloaded('01')).toBe(false)
  await downloadLesson('01', (p) => seen.push(p))
  expect(files.size).toBe(5)
  expect(seen.at(-1)).toBe(1)
  expect(await isDownloaded('01')).toBe(true)
  await removeLesson('01')
  expect(files.size).toBe(0)
})

it('lỗi giữa chừng thì xóa phần dở', async () => {
  vi.stubGlobal('fetch', async (u: string) => new Response('x', { status: u.includes('qa') ? 404 : 200 }))
  await expect(downloadLesson('01', () => {})).rejects.toThrow()
  expect(files.size).toBe(0)
})

it('audio đổi bản thì địa chỉ đổi theo', () => {
  expect(audioUrl('01', 'story')).toMatch(/^audio\/01\/story\.mp3\?v=[\d.]+$/)
})
