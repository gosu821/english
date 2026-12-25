import { useEffect, useRef } from 'react'

/** Cột sóng chạy theo âm lượng thật của micro. */
export function Wave({ analyser, bars = 21, className = '' }: { analyser: AnalyserNode | null; bars?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const els = Array.from(box.current!.children) as HTMLElement[]
    if (!analyser) return els.forEach((e) => (e.style.transform = 'scaleY(0.1)'))
    const data = new Uint8Array(analyser.frequencyBinCount)
    const mid = (els.length - 1) / 2
    let frame = 0
    const draw = () => {
      analyser.getByteFrequencyData(data)
      els.forEach((e, i) => {
        const v = data[2 + Math.round(Math.abs(i - mid) * 2)] / 255
        e.style.transform = `scaleY(${Math.max(0.1, v)})`
      })
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [analyser])
  return (
    <div ref={box} aria-hidden className={`flex h-14 items-center justify-center gap-1 ${className}`}>
      {Array.from({ length: bars }, (_, i) => <span key={i} className="h-full w-1.5 rounded-full bg-speak" style={{ transform: 'scaleY(0.1)' }} />)}
    </div>
  )
}
