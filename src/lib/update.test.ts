import { expect, it } from 'vitest'
import { safeToReload } from './update'

const calm = { hash: '#/', chatting: false, downloading: false }

it('chỉ tự tải lại ở trang Hôm nay, khi không làm dở việc gì', () => {
  expect(safeToReload(calm)).toBe(true)
  expect(safeToReload({ ...calm, hash: '' })).toBe(true)
  for (const hash of ['#/bai/01/truyen', '#/ai', '#/cai-dat', '#/bai']) expect(safeToReload({ ...calm, hash })).toBe(false)
  expect(safeToReload({ ...calm, chatting: true })).toBe(false)
  expect(safeToReload({ ...calm, downloading: true })).toBe(false)
})
