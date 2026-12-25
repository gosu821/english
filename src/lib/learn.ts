import { completePart, currentPlan, localDate, progressStore, type Part } from './progress'
import { createStore } from './store'

export const PART_NAME: Record<Part, string> = {
  story: 'Nghe truyện',
  phrases: 'Học cụm từ',
  qa: 'Hỏi đáp nhanh',
  pov: 'Nghe đổi thì',
  shadow: 'Nói nhại',
  retell: 'Tự kể lại',
}
export const PART_TAB: Record<Part, string> = { story: 'truyen', phrases: 'cum-tu', qa: 'hoi-dap', pov: 'ke-lai', retell: 'ke-lai', shadow: 'noi-nhai' }

export interface Cheer {
  id: number
  text: string
  /** Xong hết việc trong ngày thì ăn mừng to hơn. */
  big: boolean
}
export const cheerStore = createStore<Cheer | null>(null, null)

export function finishPart(lesson: string, part: Part) {
  const today = localDate()
  const before = currentPlan(progressStore.get(), today)
  progressStore.set((s) => completePart(s, lesson, part, today))
  const after = currentPlan(progressStore.get(), today)
  const big = after.complete && !before.complete
  const lessonDone = big && after.day === 7
  cheerStore.set({
    id: Date.now(),
    big,
    text: lessonDone ? 'Bạn đã học xong cả bài!' : big ? 'Xong hết việc hôm nay!' : `Xong phần: ${PART_NAME[part]}`,
  })
}
