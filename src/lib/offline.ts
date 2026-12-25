import { getLesson, TRACKS, type Track } from '../data'

const CACHE = 'lesson-audio'

/** `v` đổi khi audio được tạo lại, nên bản tải cũ không bị dùng nhầm với mốc câu mới. */
export const audioUrl = (id: string, track: Track) => `audio/${id}/${track}.mp3?v=${getLesson(id)!.audio[track].duration}`

export async function isDownloaded(id: string): Promise<boolean> {
  try {
    const cache = await caches.open(CACHE)
    const hits = await Promise.all(TRACKS.map((t) => cache.match(audioUrl(id, t))))
    return hits.every(Boolean)
  } catch {
    return false
  }
}

export async function removeLesson(id: string) {
  const cache = await caches.open(CACHE)
  await Promise.all(TRACKS.map((t) => cache.delete(audioUrl(id, t), { ignoreSearch: true })))
}

let running = 0
export const isDownloading = () => running > 0

export async function downloadLesson(id: string, onProgress: (ratio: number) => void) {
  running++
  try {
    await fetchLesson(id, onProgress)
  } finally {
    running--
  }
}

async function fetchLesson(id: string, onProgress: (ratio: number) => void) {
  const cache = await caches.open(CACHE)
  let n = 0
  try {
    await removeLesson(id)
    for (const t of TRACKS) {
      const url = audioUrl(id, t)
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      await cache.put(url, res)
      onProgress(++n / TRACKS.length)
    }
  } catch (e) {
    await removeLesson(id)
    throw e
  }
  // Xin trình duyệt đừng tự dọn bài đã tải. Bị từ chối cũng không sao.
  await navigator.storage?.persist?.().catch(() => false)
}

/** Bài đã tải thì phát từ bản lưu (dạng blob, để tua được khi mất mạng). */
export async function audioSrc(url: string): Promise<string> {
  try {
    const hit = await (await caches.open(CACHE)).match(url)
    if (hit) return URL.createObjectURL(await hit.blob())
  } catch {
    // Trình duyệt không cho dùng kho lưu thì phát thẳng từ mạng.
  }
  return url
}
