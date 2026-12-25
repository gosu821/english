import { motion } from 'motion/react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Tone = 'listen' | 'speak' | 'plain'
const TONES: Record<Tone, string> = {
  listen: 'bg-listen text-on-listen [--clay-edge:var(--listen-deep)]',
  speak: 'bg-speak text-on-speak [--clay-edge:var(--speak-deep)]',
  plain: 'bg-card text-ink border-2 border-line',
}

export function Button({ tone = 'plain', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return <button type="button" {...p} className={`clay inline-flex min-h-12 items-center justify-center gap-2 px-5 py-2 font-semibold ${TONES[tone]} ${className}`} />
}

export function IconButton({ label, active, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      {...p}
      className={`grid size-12 shrink-0 place-items-center rounded-2xl transition-colors active:bg-listen-soft disabled:opacity-40 ${active ? 'bg-listen-soft text-listen-ink' : 'text-ink hover:bg-listen-soft'} ${className}`}
    />
  )
}

export function Chip({ on, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      {...p}
      className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border-2 px-4 text-sm font-semibold transition-colors ${on ? 'border-listen bg-listen-soft text-listen-ink' : 'border-line bg-card text-muted'}`}
    >
      {children}
    </button>
  )
}

/** Dấu tích tự vẽ ra khi vừa xong. */
export function Tick({ done, size = 28 }: { done: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden className="shrink-0">
      <circle cx="14" cy="14" r="12" className={done ? 'fill-done stroke-done' : 'fill-none stroke-line'} strokeWidth="2.5" />
      {done && (
        <motion.path
          d="M8.5 14.5l3.8 3.8 7.4-8"
          className="fill-none stroke-card"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        />
      )}
    </svg>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'bad' | 'good'; children: ReactNode }) {
  const c = { info: 'bg-listen-soft text-listen-ink', bad: 'bg-bad-soft text-bad', good: 'bg-done-soft text-done-ink' }[tone]
  return <div role={tone === 'bad' ? 'alert' : 'status'} className={`rounded-2xl px-4 py-3 text-[15px] ${c}`}>{children}</div>
}

export function PageTitle({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <header className="mb-5 flex min-h-12 items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">{children}</h1>
      {side}
    </header>
  )
}
