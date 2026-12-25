import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Headphones, Mic2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { RecorderPanel } from '../../components/Recorder'
import { Button, IconButton, Notice } from '../../components/ui'
import type { Lesson } from '../../data'
import { finishPart } from '../../lib/learn'
import { audioUrl } from '../../lib/offline'
import { useRecorder } from '../../lib/useRecorder'
import { usePlayer } from '../../lib/usePlayer'

const NEED = 5

export function ShadowPart({ lesson }: { lesson: Lesson }) {
  const [i, setI] = useState(0)
  const done = useRef(new Set<number>())
  const [count, setCount] = useState(0)
  const p = usePlayer(audioUrl(lesson.id, 'story'), lesson.audio.story, { title: `${lesson.title} · Nói nhại` })
  const r = useRecorder((clip) => {
    if (clip.seconds < 0.6 || done.current.has(i)) return
    done.current.add(i)
    setCount(done.current.size)
    if (done.current.size === NEED) finishPart(lesson.id, 'shadow')
  })
  const mine = useMemo(() => new Audio(), [])
  useEffect(() => () => mine.pause(), [mine])

  const hush = () => {
    p.pause()
    mine.pause()
  }
  const move = (to: number) => {
    hush()
    r.clear()
    setI(to)
  }
  const line = lesson.story[i]

  return (
    <>
      <p className="mb-4 text-muted">Nghe một câu, bắt chước đúng nhịp và chỗ lên xuống giọng, rồi thu lại để so.</p>
      <section className="card p-5 text-center">
        <div className="flex items-center justify-between">
          <IconButton label="Câu trước" disabled={i === 0 || r.recording} onClick={() => move(i - 1)}><ChevronLeft size={28} /></IconButton>
          <p className="text-sm font-semibold text-muted">Câu {i + 1} / {lesson.story.length}</p>
          <IconButton label="Câu sau" disabled={i === lesson.story.length - 1 || r.recording} onClick={() => move(i + 1)}><ChevronRight size={28} /></IconButton>
        </div>
        <div className="grid min-h-40 place-items-center py-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16, transition: { duration: 0.1 } }} transition={{ duration: 0.22 }}>
              <h2 lang="en" className={`text-[1.7rem] font-bold transition-colors ${p.playing ? 'text-listen-ink' : ''}`}>{line.en}</h2>
              <p className="mt-2 text-muted">{line.vi}</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="mb-4 grid grid-cols-2 gap-3">
          <Button tone="listen" disabled={r.recording} onClick={() => { mine.pause(); p.playCue(i) }}><Headphones size={20} /> Nghe mẫu</Button>
          <Button disabled={!r.clip} onClick={() => { p.pause(); mine.src = r.clip!.url; void mine.play() }}><Mic2 size={20} /> Nghe tôi</Button>
        </div>
        <RecorderPanel r={r} before={hush} />
        {p.error && <div className="mt-3"><Notice tone="bad">Không phát được tiếng. Nếu đang mất mạng, hãy mở bài đã tải về máy.</Notice></div>}
      </section>
      <div className="mt-4 flex items-center gap-3">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-speak-soft">
          <motion.div className="h-full origin-left rounded-full bg-speak" initial={false} animate={{ scaleX: Math.min(1, count / NEED) }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} />
        </div>
        <p className="text-sm font-semibold tabular-nums text-muted">Đã thu {count} câu · cần {NEED}</p>
      </div>
    </>
  )
}
