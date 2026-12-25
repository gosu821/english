import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { PlayerBar } from '../../components/PlayerBar'
import { Button, Chip } from '../../components/ui'
import type { Lesson } from '../../data'
import { finishPart } from '../../lib/learn'
import { audioUrl } from '../../lib/offline'
import { createStore, useStore } from '../../lib/store'
import { forgetHeard, usePlayer } from '../../lib/usePlayer'

const waitStore = createStore('qa-wait', false, (x) => x === true)
const textStore = createStore('qa-text', true, (x) => x !== false)

export function QaPart({ lesson }: { lesson: Lesson }) {
  const wait = useStore(waitStore)
  const text = useStore(textStore)
  const [started, setStarted] = useState(false)
  const url = audioUrl(lesson.id, 'qa')
  const { cues } = lesson.audio.qa
  const p = usePlayer(url, lesson.audio.qa, {
    title: `${lesson.title} · Hỏi đáp`,
    wait,
    onCovered: () => {
      forgetHeard(url)
      finishPart(lesson.id, 'qa')
    },
  })
  if (p.playing && !started) setStarted(true)

  const cue = Math.max(0, p.cue)
  const n = Math.floor(cue / 2)
  const asking = cue % 2 === 0
  const [, end] = cues[n * 2]
  const gap = cues[n * 2 + 1][0] - end
  const yourTurn = started && asking && p.time >= end
  const left = Math.max(0, 1 - (p.time - end) / gap)
  const { q, a } = lesson.qa[n]

  return (
    <>
      {!started && <p className="mb-3 text-muted">Nghe câu hỏi rồi đáp to ngay, một hai từ cũng được. Đừng dịch trong đầu.</p>}
      <div className="mb-3 flex flex-wrap gap-2">
        <Chip on={wait} onClick={() => waitStore.set(!wait)}>Chờ tôi đáp</Chip>
        <Chip on={text} onClick={() => textStore.set(!text)}>Hiện câu hỏi</Chip>
      </div>
      <section className={`card flex min-h-60 flex-col p-4 text-center md:min-h-88 md:p-6 transition-colors duration-200 ${yourTurn ? '!border-speak !bg-speak-soft' : ''}`}>
        <p className="text-sm font-semibold text-muted">Câu {n + 1} / {lesson.qa.length}</p>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 pt-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.h2 key={n} lang="en" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10, transition: { duration: 0.1 } }} transition={{ duration: 0.22 }} className="text-[1.6rem] font-bold md:text-3xl">
              {!started ? 'Bấm phát để bắt đầu' : text ? q : <span aria-label="Câu hỏi đang ẩn" className="tracking-widest text-muted">? ? ?</span>}
            </motion.h2>
          </AnimatePresence>
          <div className="grid min-h-28 w-full place-items-center">
            <AnimatePresence mode="wait" initial={false}>
              {p.waiting ? (
                <motion.div key="wait" className="w-full" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
                  <p className="mb-2 font-display text-xl font-bold text-speak-ink">Đáp to lên!</p>
                  <Button tone="speak" className="w-full" onClick={() => { p.goCue(cue + 1); p.play() }}>Đáp rồi, nghe đáp án</Button>
                </motion.div>
              ) : yourTurn ? (
                <motion.div key="you" className="relative grid size-28 place-items-center" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0, transition: { duration: 0.1 } }} transition={{ type: 'spring', stiffness: 420, damping: 20 }}>
                  <svg viewBox="0 0 120 120" aria-hidden className="absolute inset-0 -rotate-90">
                    <circle cx="60" cy="60" r="53" className="fill-card stroke-line" strokeWidth="9" />
                    <circle cx="60" cy="60" r="53" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - left} className="fill-none stroke-speak" strokeWidth="9" strokeLinecap="round" style={{ transition: 'stroke-dashoffset 100ms linear' }} />
                  </svg>
                  <strong className="relative font-display text-xl leading-tight text-speak-ink">Đáp<br />to lên!</strong>
                </motion.div>
              ) : started && !asking ? (
                <motion.p key="ans" lang="en" initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="rounded-2xl bg-done-soft px-5 py-3 text-lg font-semibold text-done-ink">
                  {a}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </section>
      <PlayerBar p={p} step={2} noLoop />
    </>
  )
}
