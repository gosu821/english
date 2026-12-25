import { Share, Smartphone, X } from 'lucide-react'
import { installStore, isApple, isInstalled } from '../lib/install'
import { createStore, useStore } from '../lib/store'
import { Button, IconButton } from './ui'

const hiddenStore = createStore('install-hidden', false, (x) => x === true)

/** `always`: ở Cài đặt thì luôn hiện hướng dẫn. */
export function InstallCard({ always }: { always?: boolean }) {
  const event = useStore(installStore)
  const hidden = useStore(hiddenStore)
  if (isInstalled()) return always ? <p className="text-muted">Bạn đang dùng bản đã cài.</p> : null
  if (!always && (hidden || (!event && !isApple()))) return null
  return (
    <section className={`flex items-start gap-3 ${always ? '' : 'mt-5 rounded-3xl border-2 border-dashed border-line p-4'}`}>
      <Smartphone className="mt-0.5 shrink-0 text-listen-ink" />
      <div className="flex-1">
        <p className="font-semibold">Cài lên màn hình chính</p>
        {event ? (
          <Button tone="listen" className="mt-3" onClick={() => void event.prompt().finally(() => installStore.set(null))}>Cài đặt</Button>
        ) : isApple() ? (
          <p className="text-[15px] text-muted">Mở web bằng Safari, bấm <Share size={16} className="inline -translate-y-0.5" aria-label="Chia sẻ" /> Chia sẻ, rồi chọn "Thêm vào MH chính".</p>
        ) : (
          <p className="text-[15px] text-muted">Mở menu của Chrome, rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính".</p>
        )}
      </div>
      {!always && <IconButton label="Ẩn gợi ý cài đặt" className="-mr-2 -mt-2" onClick={() => hiddenStore.set(true)}><X size={20} /></IconButton>}
    </section>
  )
}
