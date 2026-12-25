import { registerSW } from 'virtual:pwa-register'
import { chatStore } from './chat'
import { isDownloading } from './offline'
import { safeToReload } from './update'

const HOUR = 60 * 60 * 1000
let waiting = false

const apply = () => {
  if (waiting && safeToReload({ hash: location.hash, chatting: chatStore.get().mode !== null, downloading: isDownloading() })) {
    waiting = false
    void update(true)
  }
}

const update = registerSW({
  onNeedRefresh() {
    waiting = true
    apply()
  },
  onRegisteredSW(_url, registration) {
    if (!registration) return
    // App cài trên điện thoại có thể mở cả tuần, nên tự hỏi bản mới khi quay lại và mỗi giờ.
    const check = () => navigator.onLine && void registration.update().catch(() => {})
    setInterval(check, HOUR)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
  },
})

addEventListener('hashchange', apply)
document.addEventListener('visibilitychange', apply)
