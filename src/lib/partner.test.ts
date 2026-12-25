import { expect, it } from 'vitest'
import { getLesson } from '../data'
import { scriptedReply, scriptedTips } from './partner'
import { SCENES } from './prompts'

const lesson = getLesson('01')!

it('kể lại: hỏi dần theo truyện, không lặp, hết thì hỏi cảm nghĩ', () => {
  const mode = { kind: 'retell' as const, lesson: '01' }
  const asked = Array.from({ length: 14 }, (_, i) => scriptedReply(mode, i + 1, 'Nam woke up late', lesson))
  expect(asked[0]).toContain(lesson.qa[0].q)
  expect(new Set(asked.slice(0, 9)).size).toBe(9)
  expect(asked.at(-1)).toMatch(/What do you think/)
})

it('đóng vai và nói tự do đều có đủ câu cho 6 lượt', () => {
  for (const mode of [{ kind: 'free' as const }, ...SCENES.map((s) => ({ kind: 'role' as const, scene: s.id }))]) {
    const asked = Array.from({ length: 6 }, (_, i) => scriptedReply(mode, i + 1, 'I like it very much'))
    expect(new Set(asked).size).toBe(6)
    expect(asked.every((a) => a.includes('?'))).toBe(true)
    expect(scriptedReply(mode, 40, 'ok then my friend')).toBeTruthy()
  }
})

it('đáp quá ngắn thì khuyên nói cả câu', () => {
  expect(scriptedReply({ kind: 'free' }, 1, 'yes')).toMatch(/full sentence/)
  expect(scriptedReply({ kind: 'free' }, 1, 'yes I do like it')).not.toMatch(/full sentence/)
})

it('góp ý khi không có AI: 3 ý, nhắc cụm chưa dùng, nói rõ là chưa sửa lỗi', () => {
  const tips = scriptedTips([{ role: 'user', content: 'He did wake up late' }], lesson)
  expect(tips).toHaveLength(3)
  expect(tips[1]).toContain('get dressed')
  expect(tips[1]).not.toContain('wake up late')
  expect(tips[2]).toMatch(/chưa sửa được lỗi/)
})
