import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { Lyrics } from '../../components/Lyrics'
import { PlayerBar } from '../../components/PlayerBar'
import { RecorderPanel } from '../../components/Recorder'
import { Button, Chip } from '../../components/ui'
import type { Lesson } from '../../data'
import { aiStore, isReady } from '../../lib/ai'
import { startChat } from '../../lib/chat'
import { finishPart } from '../../lib/learn'
import { audioUrl } from '../../lib/offline'
import { go } from '../../lib/route'
import { useStore } from '../../lib/store'
import { useRecorder } from '../../lib/useRecorder'
import { COVERED, forgetHeard, heardRatio, usePlayer } from '../../lib/usePlayer'

const MIN_SECONDS = 30

export function TellPart({ lesson }: { lesson: Lesson }) {
  const [view, setView] = useState<'now' | 'future' | 'me'>('now')
  return (
    <>
      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        <Chip on={view === 'now'} onClick={() => setView('now')}>Đang xảy ra</Chip>
        <Chip on={view === 'future'} onClick={() => setView('future')}>Sẽ xảy ra</Chip>
        <Chip on={view === 'me'} onClick={() => setView('me')}>Đến lượt bạn kể</Chip>
      </div>
      {view === 'me' ? <Retell lesson={lesson} /> : <Version key={view} lesson={lesson} track={view} />}
    </>
  )
}

function Version({ lesson, track }: { lesson: Lesson; track: 'now' | 'future' }) {
  const [en, setEn] = useState(true)
  const url = audioUrl(lesson.id, track)
  const other = audioUrl(lesson.id, track === 'now' ? 'future' : 'now')
  const [half, setHalf] = useState(() => heardRatio(url) >= COVERED)
  const p = usePlayer(url, lesson.audio[track], {
    title: `${lesson.title} · ${track === 'now' ? 'Đang xảy ra' : 'Sẽ xảy ra'}`,
    onCovered: () => {
      if (heardRatio(other) < COVERED) return setHalf(true)
      forgetHeard(url, other)
      setHalf(false)
      finishPart(lesson.id, 'pov')
    },
  })
  return (
    <>
      <p className="mb-3 text-muted">
        {track === 'now' ? 'Vẫn truyện đó, nhưng kể như đang xảy ra trước mắt.' : 'Vẫn truyện đó, nhưng kể như chuyện sắp tới.'} Để ý động từ thay đổi.
      </p>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Chip on={en} onClick={() => setEn(!en)}>Chữ tiếng Anh</Chip>
        {half && <span className="text-[15px] font-semibold text-done-ink">Bản này nghe xong rồi. Nghe tiếp bản kia nhé.</span>}
      </div>
      <Lyrics lines={lesson[track]} cue={p.cue} playing={p.playing} showEn={en} onPick={(i) => { p.goCue(i); p.play() }} />
      <PlayerBar p={p} />
    </>
  )
}

function Retell({ lesson }: { lesson: Lesson }) {
  const ready = isReady(useStore(aiStore))
  const [short, setShort] = useState(false)
  const r = useRecorder((clip) => {
    setShort(clip.seconds < MIN_SECONDS)
    if (clip.seconds >= MIN_SECONDS) finishPart(lesson.id, 'retell')
  })
  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="text-xl font-bold">Kể lại bằng lời của bạn</h2>
        <p className="mt-1 text-muted">Nói ít nhất {MIN_SECONDS} giây. Quên thì nhìn gợi ý, không cần đúng từng chữ.</p>
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Cụm từ gợi ý">
          {lesson.phrases.map((ph) => <li key={ph.en} lang="en" className="rounded-full bg-listen-soft px-3 py-1.5 text-[15px] text-listen-ink">{ph.en}</li>)}
        </ul>
        <div className="mt-5">
          <RecorderPanel r={r}>
            {short && r.clip && <p className="text-center text-[15px] text-muted">Mới {Math.round(r.clip.seconds)} giây. Kể dài thêm chút nữa nhé.</p>}
            {r.clip && <audio controls src={r.clip.url} className="w-full" aria-label="Bản thu của bạn" />}
          </RecorderPanel>
        </div>
      </section>
      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="min-w-48 flex-1">{ready ? 'Kể cho AI nghe. AI sẽ hỏi để giúp bạn kể tiếp.' : 'Muốn có người nghe và hỏi lại? Nhập API trong Cài đặt để kể với AI.'}</p>
        <Button
          tone={ready ? 'speak' : 'plain'}
          onClick={() => {
            if (!ready) return go('cai-dat')
            startChat({ kind: 'retell', lesson: lesson.id })
            go('ai')
          }}
        >
          <MessageCircle size={20} /> {ready ? 'Kể với AI' : 'Mở Cài đặt'}
        </Button>
      </section>
    </div>
  )
}
