import { readFileSync, statSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LESSON_IDS } from '../lib/progress'
import { lessons, TRACKS } from '.'

const words = (s: string) => s.split(/\s+/).length

it('đủ 10 bài, khớp danh sách trong kế hoạch học', () => expect(lessons.map((l) => l.id)).toEqual(LESSON_IDS))

describe.each(lessons.map((l) => [l.id, l] as const))('bài %s', (id, l) => {
  it('đủ nội dung', () => {
    const n = l.story.reduce((s, x) => s + words(x.en), 0)
    expect(n).toBeGreaterThanOrEqual(210)
    expect(n).toBeLessThanOrEqual(270)
    expect(l.story.every((x) => x.vi)).toBe(true)
    expect(l.now.length).toBe(l.story.length)
    expect(l.future.length).toBe(l.story.length)
    expect(l.phrases.length).toBeGreaterThanOrEqual(8)
    expect(l.phrases.every((p) => p.vi && p.examples.length === 2)).toBe(true)
    expect(l.qa.length).toBeGreaterThanOrEqual(35)
    expect(l.qa.length).toBeLessThanOrEqual(45)
  })
  it('mốc audio khớp', () => {
    const want = { story: l.story.length, now: l.now.length, future: l.future.length, phrases: l.phrases.length * 3, qa: l.qa.length * 2 }
    for (const t of TRACKS) {
      const { cues, duration } = l.audio[t]
      expect(cues.length).toBe(want[t])
      cues.forEach(([s, e], i) => {
        expect(e).toBeGreaterThan(s)
        expect(s).toBeGreaterThanOrEqual(i ? cues[i - 1][1] : 0)
      })
      expect(duration).toBeGreaterThanOrEqual(cues.at(-1)![1])
    }
    for (let i = 0; i < l.audio.qa.cues.length; i += 2)
      expect(l.audio.qa.cues[i + 1][0] - l.audio.qa.cues[i][1]).toBeGreaterThanOrEqual(4)
  })
  it('file tiếng đủ và dưới 6 MB', () => {
    const paths = TRACKS.map((t) => `public/audio/${id}/${t}.mp3`)
    expect(paths.reduce((s, p) => s + statSync(p).size, 0)).toBeLessThan(6e6)
    expect(readFileSync(paths[0]).length).toBeGreaterThan(1e5)
  })
})
