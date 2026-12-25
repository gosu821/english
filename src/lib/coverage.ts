export type Cue = [number, number]

/** Vị trí câu đang đọc (hoặc vừa đọc xong). -1 nếu chưa tới câu đầu. */
export function cueAt(cues: Cue[], t: number): number {
  let i = -1
  while (i + 1 < cues.length && cues[i + 1][0] <= t) i++
  return i
}

/** Ghi lại những giây đã thật sự được phát. Tua qua thì không tính. */
export class Coverage {
  private heard = new Set<number>()
  private last: number | null = null
  constructor(private duration: number) {}

  tick(t: number) {
    const from = this.last
    this.last = t
    if (from === null || t <= from || t - from > 2.5) return
    for (let s = Math.floor(from); s < t; s++) this.heard.add(s)
  }
  /** Gọi khi tua hoặc dừng. */
  break() {
    this.last = null
  }
  ratio() {
    return Math.min(1, this.heard.size / Math.max(1, Math.floor(this.duration)))
  }
}
