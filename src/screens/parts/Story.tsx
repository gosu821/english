import { useState } from 'react'
import { Lyrics } from '../../components/Lyrics'
import { PlayerBar } from '../../components/PlayerBar'
import { Chip } from '../../components/ui'
import type { Lesson } from '../../data'
import { finishPart } from '../../lib/learn'
import { audioUrl } from '../../lib/offline'
import { forgetHeard, usePlayer } from '../../lib/usePlayer'

export function StoryPart({ lesson }: { lesson: Lesson }) {
  const [en, setEn] = useState(true)
  const [vi, setVi] = useState(false)
  const url = audioUrl(lesson.id, 'story')
  const p = usePlayer(url, lesson.audio.story, {
    title: lesson.title,
    onCovered: () => {
      forgetHeard(url)
      finishPart(lesson.id, 'story')
    },
  })
  return (
    <>
      <p className="mb-3 text-muted">{lesson.summaryVi} Lần đầu cứ nghe hết. Lần sau tắt chữ và thử hiểu bằng tai.</p>
      <div className="mb-3 flex gap-2">
        <Chip on={en} onClick={() => setEn(!en)}>Chữ tiếng Anh</Chip>
        <Chip on={vi} onClick={() => setVi(!vi)}>Nghĩa tiếng Việt</Chip>
      </div>
      <Lyrics lines={lesson.story.map((s) => s.en)} vi={vi ? lesson.story.map((s) => s.vi) : undefined} cue={p.cue} playing={p.playing} showEn={en} onPick={(i) => { p.goCue(i); p.play() }} />
      <PlayerBar p={p} />
    </>
  )
}
