import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Coverage, cueAt, type Cue } from './coverage'
import { audioSrc } from './offline'
import { createStore, useStore } from './store'

export const rateStore = createStore('rate', 1, (x) => ([0.75, 0.9, 1, 1.1, 1.25].includes(x as number) ? (x as number) : 1))

/** Giữ độ phủ trong phiên, nên đổi tab rồi quay lại không mất phần đã nghe. */
const heard = new Map<string, Coverage>()
export const heardRatio = (url: string) => heard.get(url)?.ratio() ?? 0
export const forgetHeard = (...urls: string[]) => urls.forEach((u) => heard.delete(u))

export const COVERED = 0.9

interface Options {
  title: string
  /** Dừng sau mỗi câu có vị trí chẵn (câu hỏi) đến khi người học bấm tiếp. */
  wait?: boolean
  onCovered?: () => void
}

export function usePlayer(url: string, track: { duration: number; cues: Cue[] }, opts: Options) {
  const audio = useMemo(() => {
    const a = new Audio()
    a.preload = 'metadata'
    return a
  }, [])
  const rate = useStore(rateStore)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [loop, setLoop] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState(false)

  const latest = useRef({ ...opts, loop, cues: track.cues })
  latest.current = { ...opts, loop, cues: track.cues }
  const ctl = useRef({ stopAt: null as number | null, loopCue: -1, waited: -1, covered: false })

  useEffect(() => {
    let objectUrl = ''
    let gone = false
    setTime(0)
    setError(false)
    setWaiting(false)
    ctl.current = { stopAt: null, loopCue: -1, waited: -1, covered: false }
    void audioSrc(url).then((src) => {
      if (src.startsWith('blob:')) objectUrl = src
      if (gone) return URL.revokeObjectURL(objectUrl)
      audio.src = src
      audio.playbackRate = rateStore.get()
    })
    return () => {
      gone = true
      audio.pause()
      audio.removeAttribute('src')
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [audio, url])

  useEffect(() => {
    // defaultPlaybackRate giữ tốc độ khi nạp file khác.
    audio.defaultPlaybackRate = rate
    audio.playbackRate = rate
  }, [audio, rate])

  useEffect(() => {
    if (!heard.has(url)) heard.set(url, new Coverage(track.duration))
    const cov = () => heard.get(url) ?? heard.set(url, new Coverage(track.duration)).get(url)!
    let frame = 0
    let shown = -1

    const tick = () => {
      const t = audio.currentTime
      const { cues, wait, loop } = latest.current
      const c = ctl.current
      if (!audio.paused) {
        cov().tick(t)
        if (!c.covered && cov().ratio() >= COVERED) {
          c.covered = true
          latest.current.onCovered?.()
        }
        if (c.stopAt !== null && t >= c.stopAt) {
          c.stopAt = null
          audio.pause()
        } else if (loop && c.loopCue >= 0 && t >= cues[c.loopCue][1] + 0.25) {
          cov().break()
          audio.currentTime = cues[c.loopCue][0]
        } else if (wait) {
          const i = cueAt(cues, t)
          if (i >= 0 && i % 2 === 0 && c.waited !== i && t >= cues[i][1] + 0.1) {
            c.waited = i
            audio.pause()
            setWaiting(true)
          }
        }
      }
      if (Math.abs(t - shown) >= 0.08) {
        shown = t
        setTime(t)
      }
    }
    const loopFrames = () => {
      tick()
      frame = audio.paused ? 0 : requestAnimationFrame(loopFrames)
    }
    const on = {
      play: () => {
        setPlaying(true)
        setWaiting(false)
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(loopFrames)
      },
      pause: () => {
        setPlaying(false)
        cov().break()
        tick()
      },
      // Vẫn chạy khi tắt màn hình, lúc requestAnimationFrame ngừng.
      timeupdate: tick,
      seeking: () => cov().break(),
      error: () => audio.getAttribute('src') && setError(true),
      loadedmetadata: () => setError(false),
    }
    for (const [k, f] of Object.entries(on)) audio.addEventListener(k, f)
    return () => {
      cancelAnimationFrame(frame)
      for (const [k, f] of Object.entries(on)) audio.removeEventListener(k, f)
    }
  }, [audio, url, track.duration])

  const play = useCallback(() => {
    if (audio.error) audio.load()
    audio.play().catch((e: Error) => {
      if (e.name !== 'AbortError') setError(true)
    })
  }, [audio])

  const seek = useCallback((t: number) => {
    const c = ctl.current
    c.stopAt = null
    c.waited = -1
    const to = Math.max(0, Math.min(track.duration - 0.05, t))
    c.loopCue = Math.max(0, cueAt(latest.current.cues, to + 0.01))
    setWaiting(false)
    audio.currentTime = to
    setTime(to)
  }, [audio, track.duration])

  const cue = cueAt(track.cues, time + 0.01)

  const goCue = useCallback((i: number) => {
    const { cues } = latest.current
    seek(cues[Math.max(0, Math.min(cues.length - 1, i))][0])
  }, [seek])

  /** Phát đúng một câu rồi dừng. */
  const playCue = useCallback((i: number) => {
    goCue(i)
    ctl.current.stopAt = latest.current.cues[i][1] + 0.15
    play()
  }, [goCue, play])

  const toggle = useCallback(() => {
    ctl.current.stopAt = null
    if (audio.paused) {
      if (audio.ended) seek(0)
      play()
    } else audio.pause()
  }, [audio, play, seek])

  const toggleLoop = useCallback(() => {
    setLoop((on) => {
      ctl.current.loopCue = on ? -1 : Math.max(0, cueAt(latest.current.cues, audio.currentTime + 0.01))
      return !on
    })
  }, [audio])

  // Nút điều khiển trên màn hình khóa.
  useEffect(() => {
    const ms = navigator.mediaSession
    if (!ms || !playing) return
    ms.metadata = new MediaMetadata({ title: opts.title, artist: 'Nghe Nói Mỗi Ngày' })
    const at = () => cueAt(latest.current.cues, audio.currentTime + 0.01)
    ms.setActionHandler('play', play)
    ms.setActionHandler('pause', () => audio.pause())
    ms.setActionHandler('previoustrack', () => goCue(at() - 1))
    ms.setActionHandler('nexttrack', () => goCue(at() + 1))
  }, [playing, opts.title, audio, play, goCue])

  const pause = useCallback(() => audio.pause(), [audio])
  return { playing, time, cue, rate, loop, waiting, error, duration: track.duration, play, pause, toggle, seek, goCue, playCue, toggleLoop }
}
export type Player = ReturnType<typeof usePlayer>
