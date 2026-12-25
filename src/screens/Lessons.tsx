import { motion } from 'motion/react'
import { useState } from 'react'
import { Art } from '../components/Art'
import { DownloadButton } from '../components/DownloadButton'
import { Notice, PageTitle } from '../components/ui'
import { lessons } from '../data'
import { currentPlan, localDate, PARTS, progressStore } from '../lib/progress'
import { useStore } from '../lib/store'

export function LessonsScreen() {
  const progress = useStore(progressStore)
  const [error, setError] = useState('')
  const active = currentPlan(progress, localDate()).lesson
  return (
    <>
      <PageTitle>Bài học</PageTitle>
      <p className="-mt-2 mb-5 text-muted">Bấm mũi tên để tải bài về máy. Bài đã tải thì học được khi mất mạng.</p>
      {error && <div className="mb-4"><Notice tone="bad">{error}</Notice></div>}
      <ul className="space-y-3">
        {lessons.map((l, i) => {
          const done = progress.done[l.id]?.length ?? 0
          return (
            <motion.li
              key={l.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i, 6) * 0.04, duration: 0.3, ease: 'easeOut' }}
              className={`card flex items-center gap-2 p-3 ${l.id === active ? '!border-listen' : ''}`}
            >
              <a href={`#/bai/${l.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <Art id={l.id} className="size-20" />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-listen-ink">Bài {Number(l.id)}{l.id === active && ' · Đang học'}</span>
                  <span lang="en" className="block font-display text-xl font-bold leading-tight">{l.title}</span>
                  <span className="block text-[15px] text-muted">{l.titleVi}</span>
                  <span className="mt-2 flex gap-1" role="img" aria-label={`Đã học ${done} trên ${PARTS.length} phần`}>
                    {PARTS.map((p) => <span key={p} className={`h-1.5 w-5 rounded-full ${progress.done[l.id]?.includes(p) ? 'bg-done' : 'bg-line'}`} />)}
                  </span>
                </span>
              </a>
              <DownloadButton id={l.id} title={`bài ${Number(l.id)}`} onError={setError} />
            </motion.li>
          )
        })}
      </ul>
    </>
  )
}
