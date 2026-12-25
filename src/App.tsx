import { AnimatePresence, motion, MotionConfig } from 'motion/react'
import { BookOpen, Headphones, House, MessageCircle, Settings2 } from 'lucide-react'
import { useEffect } from 'react'
import { CheerLayer } from './components/Cheer'
import { getLesson } from './data'
import { useRoute } from './lib/route'
import { ChatScreen } from './screens/Chat'
import { LessonScreen } from './screens/Lesson'
import { LessonsScreen } from './screens/Lessons'
import { SettingsScreen } from './screens/Settings'
import { TodayScreen } from './screens/Today'

const NAV = [
  { path: '', name: 'Hôm nay', Icon: House },
  { path: 'bai', name: 'Bài học', Icon: BookOpen },
  { path: 'ai', name: 'Nói với AI', Icon: MessageCircle },
  { path: 'cai-dat', name: 'Cài đặt', Icon: Settings2 },
]

export function App() {
  const [root, id, tab] = useRoute()
  const lesson = root === 'bai' && id ? getLesson(id) : undefined
  const screen = lesson ? <LessonScreen lesson={lesson} tab={tab} />
    : root === 'bai' ? <LessonsScreen />
    : root === 'ai' ? <ChatScreen />
    : root === 'cai-dat' ? <SettingsScreen />
    : <TodayScreen />
  const key = lesson ? `bai/${id}` : root
  useEffect(() => void scrollTo(0, 0), [key, tab])

  return (
    <MotionConfig reducedMotion="user">
      <CheerLayer />
      <div className="mx-auto md:flex md:max-w-5xl md:gap-8 md:px-6">
        <nav aria-label="Chính" className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-card pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:w-52 md:shrink-0 md:border-0 md:bg-transparent md:py-8">
          <p className="mb-6 hidden items-center gap-2 px-3 font-display text-xl font-bold leading-tight md:flex">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-listen text-on-listen"><Headphones size={22} /></span>
            Nghe Nói Mỗi Ngày
          </p>
          <ul className="mx-auto flex max-w-lg justify-around md:flex-col md:gap-2">
            {NAV.map(({ path, name, Icon }) => {
              const on = root === path || (path === '' && !NAV.some((n) => n.path === root))
              return (
                <li key={path} className="flex-1">
                  <a href={`#/${path}`} aria-current={on ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors md:min-h-12 md:flex-row md:justify-start md:gap-3 md:px-4 md:text-base ${on ? 'text-listen-ink' : 'text-muted'}`}>
                    {on && <motion.span layoutId="nav" className="absolute top-1.5 h-8 w-14 rounded-full bg-listen-soft md:inset-0 md:h-full md:w-full md:rounded-2xl" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                    <Icon size={22} className="relative" />
                    <span className="relative">{name}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </nav>
        <AnimatePresence mode="wait" initial={false}>
          <motion.main
            key={key}
            className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-[calc(env(safe-area-inset-bottom)+92px)] pt-[calc(env(safe-area-inset-top)+20px)] md:mx-0 md:pb-10 md:pt-8"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0, transitionEnd: { transform: 'none' } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            {screen}
          </motion.main>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}
