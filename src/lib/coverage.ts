export type Cue = [number, number]

/** Vị trí câu đang đọc (hoặc vừa đọc xong). -1 nếu chưa tới câu đầu. */
export function cueAt(cues: Cue[], t: number): number {
  let i = -1
  while (i + 1 < cues.length && cues[i + 1][0] <= t) i++
  return i
}

/** Ghi lại những giây có lời đã thật sự được phát. Tua qua thì không tính; khoảng lặng không cần nghe. */
export class Coverage {
  private heard = new Set<number>()
  private last: number | null = null
  private spoken = new Set<number>()
  constructor(cues: Cue[]) {
    for (const [from, to] of cues) for (let s = Math.floor(from); s < to; s++) this.spoken.add(s)
  }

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
    let n = 0
    for (const s of this.spoken) if (this.heard.has(s)) n++
    return this.spoken.size ? n / this.spoken.size : 0
  }
}
