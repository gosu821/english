import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, Repeat1, SkipBack, SkipForward } from 'lucide-react'
import { rateStore, type Player } from '../lib/usePlayer'
import { IconButton, Notice } from './ui'

const RATES = [0.75, 0.9, 1, 1.1, 1.25]
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function PlayerBar({ p, step = 1, noLoop }: { p: Player; step?: number; noLoop?: boolean }) {
  const at = Math.max(0, p.cue)
  const base = at - (at % step)
  return (
    <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+84px)] z-20 mt-5 md:bottom-5">
      {p.error && (
        <div className="mb-2 rounded-2xl bg-card">
          <Notice tone="bad">Không phát được tiếng. Nếu đang mất mạng, hãy mở bài đã tải về máy.</Notice>
        </div>
      )}
      <div className="card px-4 pb-3 pt-2">
        <div className="flex items-center gap-3 text-sm tabular-nums text-muted">
          <span>{clock(p.time)}</span>
          <input
            type="range"
            className="seek"
            aria-label="Vị trí phát"
            aria-valuetext={`${clock(p.time)} trên ${clock(p.duration)}`}
            min={0}
            max={p.duration}
            step={0.1}
            value={p.time}
            style={{ ['--at' as string]: `${(p.time / p.duration) * 100}%` }}
            onChange={(e) => p.seek(Number(e.target.value))}
          />
          <span>{clock(p.duration)}</span>
        </div>
        <div className="flex items-center justify-between">
          {noLoop ? <span className="size-12" /> : <IconButton label="Lặp lại câu này" active={p.loop} onClick={p.toggleLoop}><Repeat1 /></IconButton>}
          <IconButton label="Câu trước" onClick={() => p.goCue(base - step)}><SkipBack /></IconButton>
          <button
            type="button"
            aria-label={p.playing ? 'Dừng' : 'Phát'}
            onClick={p.toggle}
            className="clay grid size-16 place-items-center !rounded-full bg-listen text-on-listen [--clay-edge:var(--listen-deep)]"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={String(p.playing)} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.09 }}>
                {p.playing ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="translate-x-0.5" />}
              </motion.span>
            </AnimatePresence>
          </button>
          <IconButton label="Câu sau" onClick={() => p.goCue(base + step)}><SkipForward /></IconButton>
          <button
            type="button"
            aria-label={`Tốc độ ${p.rate}. Bấm để đổi`}
            onClick={() => rateStore.set(RATES[(RATES.indexOf(p.rate) + 1) % RATES.length])}
            className="size-12 rounded-2xl text-sm font-semibold tabular-nums hover:bg-listen-soft"
          >
            {p.rate}x
          </button>
        </div>
      </div>
    </div>
  )
}
