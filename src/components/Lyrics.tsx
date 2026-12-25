import { useEffect, useRef } from 'react'

/** Lời thoại: câu đang đọc sáng lên và tự cuộn vào giữa. Bấm vào câu để nghe từ đó. */
export function Lyrics({ lines, vi, cue, playing, showEn, onPick }: {
  lines: string[]
  vi?: string[]
  cue: number
  playing: boolean
  showEn: boolean
  onPick: (i: number) => void
}) {
  const box = useRef<HTMLOListElement>(null)
  const touched = useRef(0)

  useEffect(() => {
    const mark = () => (touched.current = Date.now())
    const evs = ['wheel', 'touchmove'] as const
    evs.forEach((e) => addEventListener(e, mark, { passive: true }))
    return () => evs.forEach((e) => removeEventListener(e, mark))
  }, [])

  useEffect(() => {
    // Người học đang tự cuộn thì đừng giành.
    if (!playing || cue < 0 || Date.now() - touched.current < 3000) return
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    box.current?.children[cue]?.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })
  }, [cue, playing])

  return (
    <ol ref={box} className="space-y-1">
      {lines.map((en, i) => {
        const on = i === cue
        return (
          <li key={i}>
            <button
              type="button"
              aria-current={on || undefined}
              onClick={() => onPick(i)}
              className={`w-full rounded-2xl px-4 py-2.5 text-left transition-[background-color,color,opacity] duration-200 ${on ? 'bg-listen-soft text-ink' : i < cue ? 'text-muted' : 'text-ink'}`}
            >
              {showEn ? (
                <span lang="en" className="block text-lg leading-snug font-semibold">{en}</span>
              ) : (
                <span className="block h-6" aria-label={`Câu ${i + 1}`}>
                  <span className={`block h-3 translate-y-1.5 rounded-full transition-colors ${on ? 'bg-listen' : 'bg-line'}`} style={{ width: `${Math.min(100, 20 + en.length * 1.1)}%` }} />
                </span>
              )}
              {vi && <span className="mt-0.5 block text-[15px] text-muted">{vi[i]}</span>}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
