import { createStore } from './store'

export const PARTS = ['story', 'phrases', 'qa', 'pov', 'shadow', 'retell'] as const
export type Part = (typeof PARTS)[number]

export const LESSON_IDS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10']

/** Việc của từng ngày trong 7 ngày học một bài. */
export const PLAN: Part[][] = [
  ['story', 'phrases'],
  ['story', 'qa'],
  ['story', 'qa'],
  ['qa', 'pov'],
  ['qa', 'pov'],
  ['pov', 'shadow'],
  ['qa', 'shadow', 'retell'],
]

interface LessonPlan {
  day: number
  done: Part[]
  /** Ngày học xong hết việc; hôm khác mở lại thì sang ngày kế. */
  doneOn: string | null
}

export interface Progress {
  active: string
  plans: Record<string, LessonPlan>
  done: Record<string, Part[]>
  days: string[]
  finished: string[]
}

export const emptyProgress = (): Progress => ({ active: '01', plans: {}, done: {}, days: [], finished: [] })

const freshPlan = (): LessonPlan => ({ day: 1, done: [], doneOn: null })
const add = <T,>(list: T[], x: T) => (list.includes(x) ? list : [...list, x])

function nextDay(s: Progress): Progress {
  const plan = s.plans[s.active] ?? freshPlan()
  if (plan.day < PLAN.length) {
    return { ...s, plans: { ...s.plans, [s.active]: { day: plan.day + 1, done: [], doneOn: null } } }
  }
  const at = LESSON_IDS.indexOf(s.active)
  const order = [...LESSON_IDS.slice(at + 1), ...LESSON_IDS.slice(0, at)]
  const active = order.find((id) => !s.finished.includes(id)) ?? order[0]
  const plans = { ...s.plans, [s.active]: freshPlan() }
  return { ...s, active, plans }
}

function advance(s: Progress, today: string): Progress {
  const plan = s.plans[s.active]
  return plan?.doneOn && plan.doneOn !== today ? nextDay(s) : s
}

export function currentPlan(state: Progress, today: string) {
  const s = advance(state, today)
  const plan = s.plans[s.active] ?? freshPlan()
  return { lesson: s.active, day: plan.day, parts: PLAN[plan.day - 1], done: plan.done, complete: plan.doneOn !== null }
}

export function completePart(state: Progress, lesson: string, part: Part, today: string): Progress {
  const s = advance(state, today)
  const next: Progress = {
    ...s,
    done: { ...s.done, [lesson]: add(s.done[lesson] ?? [], part) },
    days: add(s.days, today),
  }
  const plan = s.plans[lesson] ?? freshPlan()
  const parts = PLAN[plan.day - 1]
  if (lesson !== s.active || !parts.includes(part)) return next
  const done = add(plan.done, part)
  const complete = parts.every((p) => done.includes(p))
  next.plans = { ...s.plans, [lesson]: { ...plan, done, doneOn: plan.doneOn ?? (complete ? today : null) } }
  if (complete && plan.day === PLAN.length) next.finished = add(s.finished, lesson)
  return next
}

export const skipToNextDay = (s: Progress, today: string) => (currentPlan(s, today).complete ? nextDay(s) : s)

export const setActive = (s: Progress, lesson: string, today: string): Progress => ({ ...advance(s, today), active: lesson })

export function localDate(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function shift(date: string, by: number): string {
  const [y, m, d] = date.split('-').map(Number)
  return localDate(new Date(y, m - 1, d + by))
}

/** Số ngày học liên tiếp. Hôm nay chưa học thì chuỗi tới hôm qua vẫn còn. */
export function streak(days: string[], today: string): number {
  const set = new Set(days)
  let at = set.has(today) ? today : shift(today, -1)
  let n = 0
  while (set.has(at)) {
    n++
    at = shift(at, -1)
  }
  return n
}

export function lastSevenDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => shift(today, i - 6))
}

export function parseProgress(raw: unknown): Progress {
  const out = emptyProgress()
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  const parts = (x: unknown) => (Array.isArray(x) ? PARTS.filter((p) => x.includes(p)) : [])
  const obj = (x: unknown) => (x && typeof x === 'object' ? (x as Record<string, any>) : {})
  if (LESSON_IDS.includes(r.active as string)) out.active = r.active as string
  if (Array.isArray(r.days)) out.days = r.days.filter((d) => /^\d{4}-\d\d-\d\d$/.test(String(d)))
  if (Array.isArray(r.finished)) out.finished = LESSON_IDS.filter((id) => (r.finished as unknown[]).includes(id))
  for (const id of LESSON_IDS) {
    const d = parts(obj(r.done)[id])
    if (d.length) out.done[id] = d
    const p = obj(r.plans)[id]
    if (p && Number.isInteger(p.day) && p.day >= 1 && p.day <= PLAN.length) {
      out.plans[id] = { day: p.day, done: parts(p.done), doneOn: typeof p.doneOn === 'string' ? p.doneOn : null }
    }
  }
  return out
}

export const progressStore = createStore('progress', emptyProgress(), parseProgress)
