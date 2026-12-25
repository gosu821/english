import type { Lesson } from '../data'
import type { ChatMessage } from './ai'

export type Mode = { kind: 'retell'; lesson: string } | { kind: 'role'; scene: string } | { kind: 'free' }

export const SCENES = [
  { id: 'cafe', vi: 'Gọi món ở quán', en: 'You are a friendly waiter in an American cafe. The learner is a customer.' },
  { id: 'interview', vi: 'Phỏng vấn xin việc', en: 'You are a kind manager. You are interviewing the learner for an office job.' },
  { id: 'directions', vi: 'Hỏi đường', en: 'You are a local person on the street. The learner is a tourist and needs directions.' },
  { id: 'smalltalk', vi: 'Làm quen người mới', en: 'You are a new coworker. You meet the learner for the first time at lunch.' },
  { id: 'hotel', vi: 'Nhận phòng khách sạn', en: 'You work at a hotel front desk. The learner is a guest who wants to check in.' },
  { id: 'doctor', vi: 'Đi khám bệnh', en: 'You are a calm doctor. The learner is your patient.' },
]

const BASE = `You are an English conversation partner for a Vietnamese adult at A2-B1 level who wants to speak more easily.
Rules:
- Speak natural, everyday American English. Use easy words and short sentences.
- Reply with 1 to 3 short sentences, then ask exactly ONE easy question. The learner should talk more than you.
- If the learner makes a mistake, naturally say the correct version in your reply, then continue. Do not explain grammar.
- If the learner is stuck or uses Vietnamese, give a simple English sentence they can say, then ask again.
- Your words will be read aloud: no lists, no markdown, no emoji.`

export function systemPrompt(mode: Mode, lesson?: Lesson): ChatMessage {
  let task = 'Have a relaxed conversation about the learner\'s daily life and interests.'
  if (mode.kind === 'role') task = `Role play. ${SCENES.find((s) => s.id === mode.scene)?.en} Stay in your role.`
  if (mode.kind === 'retell' && lesson)
    task = `The learner studied the story below and will retell it to you in their own words. Ask easy questions that help them tell the next part. When the story is finished, ask what they think about it.\n\nStory "${lesson.title}":\n${lesson.story.map((s) => s.en).join(' ')}`
  return { role: 'system', content: `${BASE}\n\n${task}` }
}

export function opening(mode: Mode, lesson?: Lesson): string {
  if (mode.kind === 'retell' && lesson) return `Hi! I want to hear the story "${lesson.title}". Can you tell me how it begins?`
  if (mode.kind === 'free') return 'Hi! It\'s nice to talk with you. How was your day?'
  const lines: Record<string, string> = {
    cafe: 'Hi there! Welcome in. What can I get for you today?',
    interview: 'Good morning! Please have a seat. Can you tell me a little about yourself?',
    directions: 'Hi! You look a little lost. Where do you want to go?',
    smalltalk: 'Hey! I don\'t think we\'ve met. I\'m Alex. What\'s your name?',
    hotel: 'Good evening, and welcome! Do you have a reservation?',
    doctor: 'Hello! Please sit down. What\'s the matter today?',
  }
  return lines[mode.kind === 'role' ? mode.scene : ''] ?? 'Hi! How are you?'
}

export const FEEDBACK: ChatMessage = {
  role: 'user',
  content: `The conversation is over. Now act as a kind teacher and write feedback in VIETNAMESE for the learner, based only on what the learner said above.
Give exactly 3 tips, each on its own line, with no introduction, no numbering and no markdown. Each tip is 1-2 short sentences. When the learner made a mistake, quote what they said and give a more natural English sentence. If there were few mistakes, suggest more natural ways to say the same thing.`,
}
