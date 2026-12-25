import { AnimatePresence, motion } from 'motion/react'
import { Mic, Square } from 'lucide-react'
import { MIC_TEXT, type useRecorder } from '../lib/useRecorder'
import { Notice } from './ui'
import { Wave } from './Wave'

export function MicButton({ on, onClick, disabled, label }: { on: boolean; onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <div className="relative grid place-items-center">
      <AnimatePresence>
        {on && (
          <motion.span
            aria-hidden
            className="absolute size-20 rounded-full bg-speak"
            initial={{ scale: 1, opacity: 0.45 }}
            animate={{ scale: 1.55, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.3, repeat: Infinity, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className="clay relative grid size-20 place-items-center !rounded-full bg-speak text-on-speak [--clay-edge:var(--speak-deep)]"
      >
        {on ? <Square size={28} fill="currentColor" /> : <Mic size={34} />}
      </button>
    </div>
  )
}

export function RecorderPanel({ r, before, children }: { r: ReturnType<typeof useRecorder>; before?: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <Wave analyser={r.analyser} />
      <MicButton
        on={r.recording}
        label={r.recording ? 'Dừng thu âm' : 'Thu âm'}
        onClick={() => {
          before?.()
          r.recording ? r.stop() : void r.start()
        }}
      />
      <p className="text-sm font-semibold text-speak-ink">{r.recording ? 'Đang thu. Bấm để dừng.' : r.clip ? 'Bấm để thu lại' : 'Bấm rồi nói to'}</p>
      {r.error && <Notice tone="bad">{MIC_TEXT[r.error]}</Notice>}
      {children}
    </div>
  )
}
