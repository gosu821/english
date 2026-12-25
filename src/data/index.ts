import type { Cue } from '../lib/coverage'

export const TRACKS = ['story', 'now', 'future', 'phrases', 'qa'] as const
export type Track = (typeof TRACKS)[number]

export interface Lesson {
  id: string
  title: string
  titleVi: string
  summaryVi: string
  story: { en: string; vi: string }[]
  now: string[]
  future: string[]
  phrases: { en: string; vi: string; examples: [string, string] }[]
  qa: { q: string; a: string }[]
  audio: Record<Track, { duration: number; cues: Cue[] }>
}

const files = import.meta.glob<Lesson>('./lessons/*.json', { eager: true, import: 'default' })

export const lessons: Lesson[] = Object.values(files).sort((a, b) => a.id.localeCompare(b.id))
export const getLesson = (id: string) => lessons.find((l) => l.id === id)
