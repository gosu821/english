/** Người nói chuyện khi người học chưa nhập API: AI miễn phí, và câu mẫu trong máy làm nền. */
import type { Lesson } from '../data'
import type { AiSettings, ChatMessage } from './ai'
import type { Mode } from './prompts'
import { createStore } from './store'

/** Dịch vụ công khai, không cần key. Khoảng 45 giây mới được 1 câu cho mỗi mạng. */
export const FREE_AI: AiSettings = { baseUrl: 'https://text.pollinations.ai/openai', apiKey: '', model: 'openai-fast', sttModel: '' }

export const freeStore = createStore('free-ai', true, (x) => x !== false)

const SCRIPT: Record<string, string[]> = {
  free: [
    'What did you do this morning?',
    'What do you like to eat for dinner?',
    'What do you usually do after work?',
    'Who do you like to spend time with? Why?',
    'What did you do last weekend?',
    'Where do you want to travel? Why?',
    'What kind of music or movies do you like?',
    'What is something new you want to learn?',
    'What makes you happy on a bad day?',
    'What will you do tomorrow?',
  ],
  cafe: [
    'Sure. What size would you like?',
    'Would you like anything to eat with that?',
    'Is that for here or to go?',
    'Do you want milk or sugar?',
    'Your total is six dollars. How would you like to pay?',
    'Here is your order. Can I get you anything else?',
    'Is this your first time here?',
  ],
  interview: [
    'Why do you want this job?',
    'What did you do in your last job?',
    'What are you good at?',
    'Tell me about a problem you solved. What happened?',
    'What time can you start work?',
    'Do you have any questions for me?',
    'Where do you see yourself in three years?',
  ],
  directions: [
    'Okay. Are you walking or taking the bus?',
    'Go straight and turn left at the bank. Can you repeat that for me?',
    'It is next to a big park. Do you see the park?',
    'It takes about ten minutes. Are you in a hurry?',
    'Is this your first time in this city?',
    'Do you need anything else, like a restaurant or a hotel?',
    'Where are you from?',
  ],
  smalltalk: [
    'Nice to meet you! Where are you from?',
    'What do you do here?',
    'How long have you lived in this city?',
    'What do you like to do on weekends?',
    'What did you bring for lunch?',
    'Do you want to get coffee later?',
    'Have you seen any good movies lately?',
  ],
  hotel: [
    'May I have your name, please?',
    'How many nights will you stay?',
    'Would you like a room with one bed or two beds?',
    'Do you want breakfast in the morning?',
    'How would you like to pay?',
    'Here is your key. Do you have any questions?',
    'What brings you to our city?',
  ],
  doctor: [
    'I see. When did it start?',
    'Where does it hurt?',
    'Did you sleep well last night?',
    'What did you eat yesterday?',
    'Are you taking any medicine?',
    'You need some rest. Can you stay home tomorrow?',
    'Do you exercise every week?',
  ],
}

const ACK = ['Good!', 'I see.', 'Nice.', 'Okay!', 'Great.']

function retellQuestions(lesson: Lesson): string[] {
  // Vài câu hỏi rải đều theo truyện.
  const story = lesson.qa.filter((x) => !x.q.startsWith('How about you'))
  const step = Math.max(1, Math.floor(story.length / 9))
  return story.filter((_, i) => i % step === 0).slice(0, 10).map((x) => x.q)
}

/** Câu đáp thứ `turn` (từ 1) của người nói chuyện. */
export function scriptedReply(mode: Mode, turn: number, said: string, lesson?: Lesson): string {
  const list = mode.kind === 'retell' && lesson ? retellQuestions(lesson) : SCRIPT[mode.kind === 'role' ? mode.scene : 'free']
  const ack = said.trim().split(/\s+/).length < 3 ? 'Good. Try a full sentence.' : ACK[turn % ACK.length]
  if (turn <= list.length) return `${ack} ${list[turn - 1]}`
  if (mode.kind === 'retell') return `${ack} You told me a lot. What do you think about the story?`
  return `${ack} Can you tell me more about that?`
}

/** Góp ý không cần AI: đếm độ dài câu và cụm từ đã dùng. Không sửa được lỗi. */
export function scriptedTips(messages: ChatMessage[], lesson?: Lesson): string[] {
  const mine = messages.filter((m) => m.role === 'user').map((m) => m.content.toLowerCase())
  const average = Math.round(mine.join(' ').split(/\s+/).filter(Boolean).length / Math.max(1, mine.length))
  const length = average < 5
    ? `Bạn nói ${mine.length} câu, mỗi câu khoảng ${average} từ. Lần sau thử nói dài hơn, thêm "because..." hoặc "and then...".`
    : `Bạn nói ${mine.length} câu, mỗi câu khoảng ${average} từ. Tốt lắm, cứ nói cả câu như vậy.`
  const unused = lesson?.phrases.map((p) => p.en).filter((p) => !mine.some((t) => t.includes(p.toLowerCase()))).slice(0, 3)
  const words = unused?.length
    ? `Lần sau thử dùng: ${unused.join(', ')}.`
    : 'Lần sau thử nối ý bằng "so", "but" và "after that".'
  return [length, words, 'Đây là góp ý theo mẫu, chưa sửa được lỗi. Muốn sửa lỗi thì dùng AI, hoặc nhập API trong Cài đặt.']
}
