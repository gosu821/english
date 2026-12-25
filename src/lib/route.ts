import { useSyncExternalStore } from 'react'

const read = () => location.hash.replace(/^#\/?/, '')
const subscribe = (f: () => void) => {
  addEventListener('hashchange', f)
  return () => removeEventListener('hashchange', f)
}
/** Địa chỉ nằm sau dấu #, nên chạy trên mọi nơi đặt web tĩnh. */
export const useRoute = () => useSyncExternalStore(subscribe, read).split('/')
export const go = (path: string, replace = false) => (replace ? location.replace(`#/${path}`) : (location.hash = `#/${path}`))
