import { ArrowDownToLine, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { downloadLesson, isDownloaded, removeLesson } from '../lib/offline'
import { IconButton } from './ui'

export function DownloadButton({ id, title, onError }: { id: string; title: string; onError: (msg: string) => void }) {
  const [state, setState] = useState<'no' | 'yes' | number>('no')
  useEffect(() => {
    let on = true
    void isDownloaded(id).then((y) => on && setState(y ? 'yes' : 'no'))
    return () => void (on = false)
  }, [id])

  if (typeof state === 'number') {
    return (
      <span role="progressbar" aria-label={`Đang tải ${title}`} aria-valuenow={Math.round(state * 100)} className="grid size-12 shrink-0 place-items-center">
        <svg width="30" height="30" viewBox="0 0 30 30" className="-rotate-90">
          <circle cx="15" cy="15" r="12" className="fill-none stroke-listen-soft" strokeWidth="4" />
          <circle cx="15" cy="15" r="12" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - state} className="fill-none stroke-listen transition-[stroke-dashoffset] duration-300" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </span>
    )
  }
  if (state === 'yes') {
    return (
      <IconButton
        label={`Đã tải ${title}. Bấm để xóa khỏi máy`}
        className="!text-done"
        onClick={() => confirm('Xóa audio bài này khỏi máy? Tiến độ học vẫn giữ.') && void removeLesson(id).then(() => setState('no'))}
      >
        <Check strokeWidth={3} />
      </IconButton>
    )
  }
  return (
    <IconButton
      label={`Tải ${title} về máy`}
      onClick={() => {
        setState(0.03)
        downloadLesson(id, setState).then(() => setState('yes'), () => {
          setState('no')
          onError('Chưa tải được. Kiểm tra mạng và chỗ trống trên máy, rồi bấm tải lại.')
        })
      }}
    >
      <ArrowDownToLine />
    </IconButton>
  )
}
