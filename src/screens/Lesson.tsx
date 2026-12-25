import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DownloadButton } from '../components/DownloadButton'
import { Button, IconButton, Notice } from '../components/ui'
import type { Lesson } from '../data'
import { currentPlan, localDate, progressStore, setActive, type Part } from '../lib/progress'
import { go } from '../lib/route'
import { useStore } from '../lib/store'
import { PhrasesPart } from './parts/Phrases'
import { QaPart } from './parts/Qa'
import { ShadowPart } from './parts/Shadow'
import { StoryPart } from './parts/Story'
import { TellPart } from './parts/Tell'

const TABS: { id: string; name: string; parts: Part[]; View: (p: { lesson: Lesson }) => React.ReactNode }[] = [
  { id: 'truyen', name: 'Truyện', parts: ['story'], View: StoryPart },
  { id: 'cum-tu', name: 'Cụm từ', parts: ['phrases'], View: PhrasesPart },
  { id: 'hoi-dap', name: 'Hỏi đáp', parts: ['qa'], View: QaPart },
  { id: 'ke-lai', name: 'Kể lại', parts: ['pov', 'retell'], View: TellPart },
  { id: 'noi-nhai', name: 'Nói nhại', parts: ['shadow'], View: ShadowPart },
]

export function LessonScreen({ lesson, tab }: { lesson: Lesson; tab?: string }) {
  const progress = useStore(progressStore)
  const [error, setError] = useState('')
  const cur = TABS.find((t) => t.id === tab) ?? TABS[0]
  const active = currentPlan(progress, localDate()).lesson === lesson.id
  const done = progress.done[lesson.id] ?? []
  const bar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = bar.current?.querySelector<HTMLElement>('[aria-current]')
    if (el && bar.current) bar.current.scrollTo({ left: el.offsetLeft - 60, behavior: 'smooth' })
  }, [cur.id])

  return (
    <>
      <header className="mb-3 flex items-center gap-1">
        <IconButton label="Về danh sách bài" className="-ml-3" onClick={() => go('bai')}><ChevronLeft size={28} /></IconButton>
        <div className="min-w-0 flex-1">
          <h1 lang="en" className="text-2xl font-bold">{lesson.title}</h1>
          <p className="text-sm text-muted">Bài {Number(lesson.id)} · {lesson.titleVi}</p>
        </div>
        <DownloadButton id={lesson.id} title={`bài ${Number(lesson.id)}`} onError={setError} />
      </header>
      {error && <div className="mb-3"><Notice tone="bad">{error}</Notice></div>}
      {!active && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-listen-soft px-4 py-3">
          <p className="text-[15px]">Bạn đang xem thử bài này.</p>
          <Button className="!min-h-11 !px-4 text-sm" onClick={() => progressStore.set((s) => setActive(s, lesson.id, localDate()))}>Chọn làm bài đang học</Button>
        </div>
      )}
      <nav ref={bar} aria-label="Các phần của bài" className="relative -mx-4 mb-5 flex gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none]">
        {TABS.map((t) => {
          const on = t.id === cur.id
          return (
            <button
              key={t.id}
              type="button"
              aria-current={on ? 'page' : undefined}
              onClick={() => go(`bai/${lesson.id}/${t.id}`, true)}
              className={`relative min-h-11 shrink-0 rounded-full px-4 text-[15px] font-semibold transition-colors ${on ? 'text-on-listen' : 'text-muted'}`}
            >
              {on && <motion.span layoutId="tab" className="absolute inset-0 rounded-full bg-listen" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative flex items-center gap-1.5">
                {t.name}
                {t.parts.every((p) => done.includes(p)) && <span className="size-2.5 rounded-full bg-done ring-2 ring-card"><span className="sr-only">đã học</span></span>}
              </span>
            </button>
          )
        })}
      </nav>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={cur.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.08 } }} transition={{ duration: 0.18 }}>
          <cur.View lesson={lesson} />
        </motion.div>
      </AnimatePresence>
    </>
  )
}
