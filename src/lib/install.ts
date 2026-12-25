import { createStore } from './store'

interface InstallEvent extends Event {
  prompt(): Promise<void>
}
/** Android và Chrome cho web tự mở hộp cài đặt; iPhone thì không. */
export const installStore = createStore<InstallEvent | null>(null, null)

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  installStore.set(e as InstallEvent)
})
window.addEventListener('appinstalled', () => installStore.set(null))

export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true
export const isApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
