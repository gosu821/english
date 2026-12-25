import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import { cheerStore } from '../lib/learn'
import { useStore } from '../lib/store'
import { Tick } from './ui'

const COLORS = ['var(--listen)', 'var(--speak)', 'var(--done)', '#f472b6', '#fde047']

function Confetti() {
  if (useReducedMotion()) return null
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {Array.from({ length: 28 }, (_, i) => {
        const dir = (i / 28) * Math.PI * 2
        const far = 130 + ((i * 53) % 130)
        return (
          <motion.span
            key={i}
            className="absolute left-1/2 top-1/3 h-4 w-2.5 rounded-sm"
            style={{ background: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, scale: 0, rotate: 0 }}
            animate={{ x: Math.cos(dir) * far, y: [0, Math.sin(dir) * far, Math.sin(dir) * far + 420], scale: [0, 1, 1], rotate: 360 + i * 40, opacity: [1, 1, 0] }}
            transition={{ duration: 1.9, times: [0, 0.3, 1], ease: ['easeOut', 'easeIn'] }}
          />
        )
      })}
    </div>
  )
}

export function CheerLayer() {
  const cheer = useStore(cheerStore)
  useEffect(() => {
    if (!cheer) return
    const t = setTimeout(() => cheerStore.set(null), cheer.big ? 3200 : 2200)
    return () => clearTimeout(t)
  }, [cheer])
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+12px)] z-50 flex justify-center px-4">
      <AnimatePresence>
        {cheer && (
          <motion.div
            key={cheer.id}
            initial={{ y: -70, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -40, opacity: 0, transition: { duration: 0.18 } }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            className="card flex items-center gap-3 px-5 py-3 font-semibold"
          >
            <Tick done size={32} />
            {cheer.text}
          </motion.div>
        )}
      </AnimatePresence>
      {cheer?.big && <Confetti key={cheer.id} />}
    </div>
  )
}
