import { motion } from 'motion/react'
import { ArrowRight, Flame } from 'lucide-react'
import { Art } from '../components/Art'
import { InstallCard } from '../components/InstallCard'
import { Button, Tick } from '../components/ui'
import { getLesson } from '../data'
import { PART_NAME, PART_TAB } from '../lib/learn'
import { currentPlan, lastSevenDays, localDate, PLAN, progressStore, skipToNextDay, streak } from '../lib/progress'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

const WEEKDAY = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const HINT = {
  story: 'Nghe 2–3 lần, chưa cần hiểu hết.',
  phrases: 'Nghe rồi lặp lại từng cụm.',
  qa: 'Nghe câu hỏi, đáp to ngay.',
  pov: 'Vẫn truyện đó, đổi thì của động từ.',
  shadow: 'Nói theo sát giọng mẫu.',
  retell: 'Kể bằng lời của bạn, sai cũng được.',
}

export function TodayScreen() {
  const progress = useStore(progressStore)
  const today = localDate()
  const plan = currentPlan(progress, today)
  const lesson = getLesson(plan.lesson)!
  const n = streak(progress.days, today)
  const next = plan.parts.find((p) => !plan.done.includes(p)) ?? plan.parts[0]
  const open = (part: keyof typeof PART_TAB) => go(`bai/${lesson.id}/${PART_TAB[part]}`)

  return (
    <>
      <section aria-label="Chuỗi ngày học" className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Flame size={34} className={n ? 'fill-speak text-speak-deep' : 'text-muted'} />
          <div>
            <motion.p key={n} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }} className="font-display text-2xl font-bold leading-none">
              {n} ngày
            </motion.p>
            <p className="text-sm text-muted">{n ? 'liên tiếp' : 'Học hôm nay để bắt đầu'}</p>
          </div>
        </div>
        <ol className="flex gap-1.5">
          {lastSevenDays(today).map((d) => {
            const did = progress.days.includes(d)
            const [y, m, day] = d.split('-').map(Number)
            const w = WEEKDAY[new Date(y, m - 1, day).getDay()]
            return (
              <li key={d} className={`flex flex-col items-center gap-1 text-xs ${d === today ? 'font-semibold text-ink' : 'text-muted'}`}>
                <span className={`size-5 rounded-full border-2 ${did ? 'border-speak bg-speak' : d === today ? 'border-speak' : 'border-line'}`} />
                <span>{w}</span>
                <span className="sr-only">{did ? 'có học' : 'chưa học'}</span>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="card overflow-hidden p-5">
        <div className="flex items-center gap-4">
          <motion.div initial={{ rotate: -8, scale: 0.85 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
            <Art id={lesson.id} className="size-28 sm:size-32" />
          </motion.div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-listen-ink">Bài {Number(lesson.id)} · Ngày {plan.day}/{PLAN.length}</p>
            <h1 lang="en" className="mt-1 text-[1.7rem] font-bold sm:text-3xl">{lesson.title}</h1>
            <p className="text-muted">{lesson.titleVi}</p>
          </div>
        </div>

        <div className="mt-5 flex gap-1.5" role="img" aria-label={`Ngày ${plan.day} trên ${PLAN.length}`}>
          {PLAN.map((_, i) => (
            <span key={i} className="h-2.5 flex-1 overflow-hidden rounded-full bg-listen-soft">
              <motion.span
                className="block h-full origin-left rounded-full bg-done"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: i + 1 < plan.day || plan.complete && i + 1 === plan.day ? 1 : i + 1 === plan.day ? plan.done.length / plan.parts.length : 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.4, ease: 'easeOut' }}
              />
            </span>
          ))}
        </div>

        <ul className="mt-4 divide-y-2 divide-line/60">
          {plan.parts.map((p) => (
            <li key={p}>
              <button type="button" onClick={() => open(p)} className="flex min-h-16 w-full items-center gap-3 rounded-xl py-2 text-left">
                <Tick done={plan.done.includes(p)} />
                <span className="flex-1">
                  <span className="block font-semibold">{PART_NAME[p]}</span>
                  <span className="block text-sm text-muted">{HINT[p]}</span>
                </span>
                <ArrowRight size={20} className="text-muted" />
              </button>
            </li>
          ))}
        </ul>

        {plan.complete ? (
          <div className="mt-4">
            <p className="mb-3 font-semibold text-done-ink">Hôm nay xong rồi. Mai mở lại để sang {plan.day === PLAN.length ? 'bài mới' : `ngày ${plan.day + 1}`}.</p>
            <Button className="w-full" onClick={() => progressStore.set((s) => skipToNextDay(s, today))}>Còn sức? Học tiếp luôn</Button>
          </div>
        ) : (
          <Button tone={next === 'shadow' || next === 'retell' ? 'speak' : 'listen'} className="mt-4 min-h-14 w-full text-lg" onClick={() => open(next)}>
            {plan.done.length ? 'Học tiếp' : 'Bắt đầu'}: {PART_NAME[next].toLowerCase()}
          </Button>
        )}
      </section>
      <InstallCard />
    </>
  )
}
