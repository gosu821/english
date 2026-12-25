import { expect, it } from 'vitest'
import { joinHeard } from './speech'

it('ghép các đoạn nghe được', () => expect(joinHeard(['I went home', 'and slept'])).toBe('I went home and slept'))
it('Chrome Android gửi lại cả câu đã dài thêm thì không lặp chữ', () =>
  expect(joinHeard(['I', 'I went', 'I went home', ''])).toBe('I went home'))
it('không nuốt nhầm từ mới có đầu giống', () => expect(joinHeard(['I', 'Iris is here'])).toBe('I Iris is here'))
