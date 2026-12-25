import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Coverage, cueAt } from './coverage'
import { completePart, currentPlan, emptyProgress, localDate, parseProgress, PLAN, skipToNextDay, streak } from './progress'
import { createStore } from './store'

const finishDay = (s: ReturnType<typeof emptyProgress>, day: string) =>
  currentPlan(s, day).parts.reduce((acc, p) => completePart(acc, currentPlan(acc, day).lesson, p, day), s)

describe('kế hoạch 7 ngày', () => {
  it('bắt đầu ở bài 01 ngày 1', () => {
    expect(currentPlan(emptyProgress(), '2026-01-01')).toMatchObject({ lesson: '01', day: 1, parts: ['story', 'phrases'], done: [] })
  })
  it('xong hết việc thì hôm sau mới sang ngày kế', () => {
    const s = finishDay(emptyProgress(), '2026-01-01')
    expect(currentPlan(s, '2026-01-01')).toMatchObject({ day: 1, complete: true })
    expect(currentPlan(s, '2026-01-02')).toMatchObject({ day: 2, complete: false, done: [] })
  })
  it('làm dở thì hôm sau vẫn ở ngày đó, giữ phần đã xong', () => {
    const s = completePart(emptyProgress(), '01', 'story', '2026-01-01')
    expect(currentPlan(s, '2026-01-05')).toMatchObject({ day: 1, done: ['story'] })
  })
  it('có thể học vượt', () => {
    const s = skipToNextDay(finishDay(emptyProgress(), '2026-01-01'), '2026-01-01')
    expect(currentPlan(s, '2026-01-01').day).toBe(2)
  })
  it('hết ngày 7 thì sang bài sau', () => {
    let s = emptyProgress()
    for (let d = 1; d <= PLAN.length; d++) s = finishDay(s, `2026-01-0${d}`)
    expect(s.finished).toEqual(['01'])
    expect(currentPlan(s, '2026-01-08')).toMatchObject({ lesson: '02', day: 1 })
  })
  it('học phần của bài khác không đổi kế hoạch nhưng vẫn tính ngày học', () => {
    const s = completePart(emptyProgress(), '05', 'story', '2026-01-01')
    expect(currentPlan(s, '2026-01-01').done).toEqual([])
    expect(s.done['05']).toEqual(['story'])
    expect(s.days).toEqual(['2026-01-01'])
  })
})

describe('chuỗi ngày', () => {
  it('còn sống nếu hôm qua có học, đứt nếu bỏ một ngày', () => {
    const days = ['2026-02-27', '2026-02-28', '2026-03-01']
    expect(streak(days, '2026-03-01')).toBe(3)
    expect(streak(days, '2026-03-02')).toBe(3)
    expect(streak(days, '2026-03-03')).toBe(0)
    expect(streak([], '2026-03-03')).toBe(0)
  })
  it('dùng ngày theo giờ máy, không theo UTC', () => {
    expect(localDate(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05')
    expect(localDate(new Date(2026, 0, 5, 23, 55))).toBe('2026-01-05')
  })
})

describe('độ phủ khi nghe', () => {
  it('nghe hết thì gần 1', () => {
    const c = new Coverage([[0, 60]])
    for (let t = 0; t <= 60; t += 0.25) c.tick(t)
    expect(c.ratio()).toBeGreaterThan(0.95)
  })
  it('kéo tua đến cuối không tính là đã nghe', () => {
    const c = new Coverage([[0, 60]])
    c.tick(0); c.tick(1); c.tick(58); c.tick(60)
    expect(c.ratio()).toBeLessThan(0.1)
  })
  it('tắt màn hình, nhịp báo thưa 1 giây vẫn tính đủ', () => {
    const c = new Coverage([[0, 60]])
    for (let t = 0; t <= 60; t += 1.25) c.tick(t)
    expect(c.ratio()).toBeGreaterThan(0.95)
  })
})

it('bỏ qua khoảng lặng vẫn được tính là nghe đủ (chế độ chờ tôi đáp)', () => {
  const cues: [number, number][] = Array.from({ length: 20 }, (_, i) => [i * 6 + 0.4, i * 6 + 2.1])
  const c = new Coverage(cues)
  for (const [s, e] of cues) {
    for (let t = s; t < e + 0.1; t += 0.1) c.tick(t)
    c.break()
  }
  expect(c.ratio()).toBeGreaterThan(0.95)
})

it('cueAt trả câu đang đọc, giữ nguyên trong khoảng lặng', () => {
  const cues: [number, number][] = [[0.5, 2], [6, 7]]
  expect([0, 0.5, 3, 6.5, 99].map((t) => cueAt(cues, t))).toEqual([-1, 0, 0, 1, 1])
})

describe('lưu trên máy', () => {
  beforeEach(() => localStorage.clear())
  it('đọc lại được', () => {
    createStore('k', { a: 1 }, (x) => x as { a: number }).set({ a: 2 })
    expect(createStore('k', { a: 1 }, (x) => x as { a: number }).get()).toEqual({ a: 2 })
  })
  it('dữ liệu hỏng thì về mặc định', () => {
    localStorage.setItem('p', '{hỏng')
    expect(createStore('p', emptyProgress(), parseProgress).get()).toEqual(emptyProgress())
    localStorage.setItem('p', JSON.stringify({ active: 5, days: 'x', done: null, plans: { '01': { day: 99 } } }))
    expect(createStore('p', emptyProgress(), parseProgress).get()).toEqual(emptyProgress())
  })
  it('localStorage bị chặn thì vẫn chạy', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    const s = createStore('k', 1, (x) => x as number)
    s.set(2)
    expect(s.get()).toBe(2)
    spy.mockRestore()
  })
})
