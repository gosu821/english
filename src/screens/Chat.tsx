import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { ArrowUp, BookOpen, Coffee, Lightbulb, MessageCircle, RotateCcw, Volume2, VolumeX } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MicButton } from '../components/Recorder'
import { Button, IconButton, Notice, PageTitle } from '../components/ui'
import { Wave } from '../components/Wave'
import { getLesson } from '../data'
import { AiError, aiStore, ERROR_TEXT, isReady, transcribe } from '../lib/ai'
import { chatStore, endChat, leaveChat, retry, send, startChat, userTurns } from '../lib/chat'
import { finishPart } from '../lib/learn'
import { freeStore } from '../lib/partner'
import { currentPlan, localDate, progressStore } from '../lib/progress'
import { SCENES } from '../lib/prompts'
import { go } from '../lib/route'
import { canRecognize, listen, speak, stopSpeaking } from '../lib/speech'
import { createStore, useStore } from '../lib/store'
import { MIC_TEXT, useRecorder } from '../lib/useRecorder'
import { rateStore } from '../lib/usePlayer'

const voiceStore = createStore('ai-voice', true, (x) => x !== false)

export function ChatScreen() {
  const { mode } = useStore(chatStore)
  return mode ? <Conversation /> : <Picker />
}

/** Cho người học biết đang nói với ai, và lời nói đi đâu. */
function PartnerNote() {
  const ready = isReady(useStore(aiStore))
  const free = useStore(freeStore)
  if (ready) return null
  return (
    <p className="mb-4 rounded-2xl bg-speak-soft px-4 py-3 text-[15px] text-speak-ink">
      {free
        ? 'Không cần API: dùng AI miễn phí (Pollinations), câu bạn nói được gửi tới họ. Khi nó bận thì dùng câu mẫu.'
        : 'Đang dùng câu mẫu trong máy: không gửi gì đi, chưa sửa được lỗi.'}{' '}
      <a href="#/cai-dat" className="font-semibold underline">Cài đặt</a>
    </p>
  )
}

function Picker() {
  const lesson = getLesson(currentPlan(useStore(progressStore), localDate()).lesson)!
  const item = 'card flex w-full items-center gap-4 p-4 text-left transition-colors hover:!border-speak'
  return (
    <>
      <PageTitle>Nói với AI</PageTitle>
      <PartnerNote />
      <div className="space-y-3">
        <button type="button" className={item} onClick={() => startChat({ kind: 'retell', lesson: lesson.id })}>
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-speak-soft text-speak-ink"><BookOpen /></span>
          <span><span className="block font-display text-xl font-bold">Kể lại bài {Number(lesson.id)}</span><span lang="en" className="block text-muted">{lesson.title}</span></span>
        </button>
        <button type="button" className={item} onClick={() => startChat({ kind: 'free' })}>
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-speak-soft text-speak-ink"><MessageCircle /></span>
          <span><span className="block font-display text-xl font-bold">Nói tự do</span><span className="block text-muted">Chuyện trong ngày, sở thích, gì cũng được</span></span>
        </button>
      </div>
      <h2 className="mb-3 mt-7 flex items-center gap-2 text-xl font-bold"><Coffee size={22} className="text-speak-ink" /> Đóng vai</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SCENES.map((s) => (
          <button key={s.id} type="button" onClick={() => startChat({ kind: 'role', scene: s.id })} className="card min-h-20 p-4 text-left font-semibold transition-colors hover:!border-speak">{s.vi}</button>
        ))}
      </div>
    </>
  )
}

function Conversation() {
  const chat = useStore(chatStore)
  const settings = useStore(aiStore)
  const voice = useStore(voiceStore)
  const [speaking, setSpeaking] = useState(false)
  const [hearing, setHearing] = useState(false)
  const [heard, setHeard] = useState('')
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const [draft, setDraft] = useState('')
  const ear = useRef<{ stop(): void; abort(): void } | null>(null)
  const alive = useRef(true)
  const end = useRef<HTMLDivElement>(null)
  const useApiEar = isReady(settings) && Boolean(settings.sttModel)
  const canTalk = useApiEar || canRecognize()

  const say = useCallback((text: string) => {
    setSpeaking(true)
    speak(text, Math.min(1, rateStore.get()), () => alive.current && setSpeaking(false))
  }, [])

  const submit = useCallback(async (text: string) => {
    const t = text.trim()
    if (!t) return
    setNote('')
    const answer = await send(t)
    if (answer && alive.current && voiceStore.get()) say(answer)
  }, [say])

  const rec = useRecorder(async (clip) => {
    setWriting(true)
    try {
      const text = await transcribe(aiStore.get(), clip.blob)
      if (!alive.current) return
      if (text) void submit(text)
      else setNote('Không nghe rõ. Nói to hơn một chút rồi thử lại.')
    } catch (e) {
      if (alive.current) setNote(`Chưa chuyển được giọng thành chữ. ${ERROR_TEXT[e instanceof AiError ? e.kind : 'other']}`)
    } finally {
      if (alive.current) setWriting(false)
    }
  })

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      ear.current?.abort()
      stopSpeaking()
    }
  }, [])

  // Cuộc mới: AI nói câu mở đầu.
  const first = chat.messages.length === 1 ? chat.messages[0].content : ''
  useEffect(() => {
    if (first && voiceStore.get()) say(first)
  }, [first, say])

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [chat.messages.length, chat.partial, chat.tips, chat.error, heard])

  const talking = hearing || rec.recording
  const busy = chat.phase !== 'idle' || writing

  function mic() {
    setNote('')
    stopSpeaking()
    setSpeaking(false)
    if (useApiEar) return rec.recording ? rec.stop() : void rec.start()
    if (hearing) return ear.current?.stop()
    setHeard('')
    try {
      ear.current = listen(setHeard, (text, error) => {
        if (!alive.current) return
        ear.current = null
        setHearing(false)
        setHeard('')
        if (text) void submit(text)
        else setNote(error === 'denied' ? MIC_TEXT.denied : error ? 'Trình duyệt không nhận được giọng. Kiểm tra mạng, hoặc gõ chữ bên dưới.' : 'Không nghe rõ. Nói to hơn một chút rồi thử lại.')
      })
      setHearing(true)
    } catch {
      setNote('Trình duyệt không nhận được giọng. Hãy gõ chữ bên dưới.')
    }
  }

  async function finish() {
    ear.current?.abort()
    ear.current = null
    setHearing(false)
    setHeard('')
    stopSpeaking()
    setSpeaking(false)
    const s = chatStore.get()
    const mode = s.mode
    if (userTurns(s) === 0) return leaveChat()
    if (mode?.kind === 'retell' && userTurns(s) >= 3) finishPart(mode.lesson, 'retell')
    await endChat()
  }

  const title = chat.mode?.kind === 'retell' ? getLesson(chat.mode.lesson)!.title : chat.mode?.kind === 'role' ? SCENES.find((s) => s.id === (chat.mode as { scene: string }).scene)!.vi : 'Nói tự do'
  const status = talking ? 'Đang nghe bạn. Nói xong thì bấm.' : writing ? 'Đang ghi lại lời bạn...' : chat.phase === 'thinking' ? 'AI đang nghĩ...' : chat.phase === 'ending' ? 'Đang viết góp ý...' : speaking ? 'AI đang nói' : canTalk ? 'Bấm rồi nói' : 'Trình duyệt này không nhận được giọng. Hãy gõ chữ.'

  return (
    <div className="flex min-h-[calc(100dvh-150px)] flex-col md:min-h-[calc(100dvh-80px)]">
      <header className="mb-4 flex items-center gap-2">
        <h1 className="min-w-0 flex-1 text-2xl font-bold">{title}</h1>
        <IconButton label="AI đọc to câu trả lời" active={voice} onClick={() => { if (voice) { stopSpeaking(); setSpeaking(false) } voiceStore.set(!voice) }}>{voice ? <Volume2 /> : <VolumeX />}</IconButton>
        {!chat.tips && <Button className="!min-h-11 !px-4 text-sm" disabled={busy || rec.recording} onClick={() => void finish()}>Kết thúc</Button>}
      </header>

      <ol className="flex-1 space-y-3" aria-live="polite">
        {chat.messages.map((m, i) => (
          <motion.li key={i} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2 }} className={`flex ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'user' ? (
              <p lang="en" className="max-w-[85%] rounded-3xl rounded-br-md bg-speak px-4 py-2.5 text-[17px] text-on-speak">{m.content}</p>
            ) : (
              <button type="button" lang="en" title="Nghe lại câu này" onClick={() => say(m.content)} className="max-w-[85%] rounded-3xl rounded-bl-md border-2 border-line bg-card px-4 py-2.5 text-left text-[17px]">{m.content}</button>
            )}
          </motion.li>
        ))}
        {chat.phase === 'thinking' && (
          <li className="flex">
            <div lang="en" className="max-w-[85%] rounded-3xl rounded-bl-md border-2 border-line bg-card px-4 py-2.5 text-[17px]">
              {chat.partial || (
                <span className="flex h-7 items-center gap-1.5" role="img" aria-label="AI đang nghĩ">
                  {[0, 1, 2].map((d) => <motion.span key={d} className="size-2.5 rounded-full bg-listen" animate={{ y: [0, -6, 0] }} transition={{ duration: 0.7, repeat: Infinity, delay: d * 0.13 }} />)}
                </span>
              )}
            </div>
          </li>
        )}
        {heard && <li className="flex justify-end"><p lang="en" className="max-w-[85%] rounded-3xl rounded-br-md border-2 border-dashed border-speak px-4 py-2.5 text-[17px] text-speak-ink">{heard}</p></li>}
      </ol>

      {chat.canned && !chat.tips && (
        <p className="mt-3 text-center text-sm text-muted">AI miễn phí đang bận hoặc đã tắt, câu này là câu mẫu.</p>
      )}

      {chat.error && (
        <div className="mt-4 space-y-3">
          <Notice tone="bad">{ERROR_TEXT[chat.error.kind]}{chat.error.detail && ` Chi tiết: ${chat.error.detail}`}</Notice>
          <div className="flex flex-wrap gap-3">
            <Button tone="listen" onClick={() => void retry().then((a) => a && alive.current && voiceStore.get() && say(a))}><RotateCcw size={18} /> Gửi lại</Button>
            <Button onClick={() => go('cai-dat')}>Xem lại API</Button>
          </div>
        </div>
      )}

      {chat.tips ? (
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card mt-5 p-5">
          <h2 className="flex items-center gap-2 text-xl font-bold"><Lightbulb className="text-speak-ink" /> Góp ý cho bạn</h2>
          <ul className="mt-3 space-y-3">
            {chat.tips.map((t, i) => <motion.li key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12 }} className="rounded-2xl bg-listen-soft px-4 py-3">{t}</motion.li>)}
          </ul>
          <Button tone="speak" className="mt-5 w-full" onClick={leaveChat}>Nói chuyện khác</Button>
        </motion.section>
      ) : (
        <section className="sticky bottom-[calc(env(safe-area-inset-bottom)+76px)] z-20 mt-5 md:bottom-4">
          <div className="card p-4">
            {note && <div className="mb-3"><Notice tone="bad">{note}</Notice></div>}
            {rec.error && <div className="mb-3"><Notice tone="bad">{MIC_TEXT[rec.error]}</Notice></div>}
            {canTalk && (
              <div className="mb-3 flex items-center justify-center gap-4">
                <Face state={talking ? 'listen' : busy ? 'think' : speaking ? 'speak' : 'idle'} />
                <MicButton on={talking} disabled={busy} label={talking ? 'Nói xong' : 'Bắt đầu nói'} onClick={mic} />
                <div className="w-16">{rec.recording && <Wave analyser={rec.analyser} bars={7} />}</div>
              </div>
            )}
            <p role="status" className="mb-3 text-center text-sm font-semibold text-muted">{status}</p>
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (busy || !draft.trim()) return
                void submit(draft)
                setDraft('')
              }}
            >
              <input lang="en" aria-label="Gõ câu tiếng Anh" placeholder="Hoặc gõ tiếng Anh" value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-12 w-full min-w-0 rounded-2xl border-2 border-line bg-bg px-4 text-base placeholder:text-muted" />
              <button type="submit" aria-label="Gửi" disabled={busy || !draft.trim()} className="clay grid size-12 shrink-0 place-items-center bg-listen text-on-listen [--clay-edge:var(--listen-deep)]"><ArrowUp /></button>
            </form>
          </div>
        </section>
      )}
      <div ref={end} className="scroll-mb-80" />
    </div>
  )
}

/** Khuôn mặt AI: đổi dáng khi nghe, nghĩ, nói. */
function Face({ state }: { state: 'idle' | 'listen' | 'think' | 'speak' }) {
  const still = useReducedMotion()
  // Lúc nói dùng miệng há riêng: co giãn nét vẽ sẽ làm méo miệng.
  const mouth = {
    idle: 'M22 42c5 4 15 4 20 0',
    listen: 'M27 43c3 2 7 2 10 0',
    think: 'M26 43h12',
    speak: '',
  }[state]
  return (
    <motion.svg viewBox="0 0 64 64" className="size-16" aria-hidden animate={{ rotate: state === 'listen' ? 8 : state === 'think' ? -6 : 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
      <rect x="4" y="6" width="56" height="52" rx="20" className="fill-listen" />
      <AnimatePresence initial={false}>
        <motion.g key={state === 'think' ? 'up' : 'mid'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fill-on-listen">
          <circle cx={state === 'think' ? 27 : 23} cy={state === 'think' ? 23 : 28} r={state === 'listen' ? 5.5 : 4.5} />
          <circle cx={state === 'think' ? 45 : 41} cy={state === 'think' ? 23 : 28} r={state === 'listen' ? 5.5 : 4.5} />
        </motion.g>
      </AnimatePresence>
      {state === 'speak' ? (
        <ellipse cx="32" cy="43" rx="7" ry="4" className="fill-on-listen">
          {!still && <animate attributeName="ry" values="3;7;4;6;3" dur="0.8s" repeatCount="indefinite" />}
        </ellipse>
      ) : (
        <path d={mouth} className="fill-none stroke-on-listen" strokeWidth="4" strokeLinecap="round" />
      )}
    </motion.svg>
  )
}
