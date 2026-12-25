import { useEffect, useRef } from 'react'
import { PlayerBar } from '../../components/PlayerBar'
import type { Lesson } from '../../data'
import { finishPart } from '../../lib/learn'
import { audioUrl } from '../../lib/offline'
import { forgetHeard, usePlayer } from '../../lib/usePlayer'

export function PhrasesPart({ lesson }: { lesson: Lesson }) {
  const url = audioUrl(lesson.id, 'phrases')
  const p = usePlayer(url, lesson.audio.phrases, {
    title: `${lesson.title} · Cụm từ`,
    onCovered: () => {
      forgetHeard(url)
      finishPart(lesson.id, 'phrases')
    },
  })
  const list = useRef<HTMLOListElement>(null)
  const at = Math.floor(p.cue / 3)
  useEffect(() => {
    if (p.playing && at >= 0) list.current?.children[at]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [at, p.playing])

  return (
    <>
      <p className="mb-4 text-muted">Sau mỗi câu có một khoảng lặng. Lặp lại thật to trong khoảng đó.</p>
      <ol ref={list} className="space-y-3">
        {lesson.phrases.map((ph, i) => (
          <li key={ph.en} className={`card p-4 transition-colors duration-200 ${i === at ? '!border-listen' : ''}`}>
            {[ph.en, ...ph.examples].map((text, k) => {
              const on = p.cue === i * 3 + k
              return (
                <button
                  key={k}
                  type="button"
                  lang="en"
                  onClick={() => { p.goCue(i * 3 + k); p.play() }}
                  className={`block min-h-11 w-full rounded-xl px-3 py-1.5 text-left transition-colors ${on ? 'bg-listen-soft' : ''} ${k ? 'text-[17px]' : 'font-display text-xl font-bold'}`}
                >
                  {text}
                  {k === 0 && <span lang="vi" className="block font-sans text-[15px] font-normal text-muted">{ph.vi}</span>}
                </button>
              )
            })}
          </li>
        ))}
      </ol>
      <PlayerBar p={p} />
    </>
  )
}
