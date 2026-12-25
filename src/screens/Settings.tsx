import { Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { InstallCard } from '../components/InstallCard'
import { Button, IconButton, Notice, PageTitle } from '../components/ui'
import { AiError, aiStore, chat, checkBaseUrl, emptySettings, ERROR_TEXT, isReady, normalizeBaseUrl, type AiSettings } from '../lib/ai'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

function Field({ label, hint, error, side, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; side?: ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">{label}</label>
      <div className="mt-1.5 flex items-center gap-1">
        <input
          id={id}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-h`}
          {...p}
          className={`min-h-12 w-full min-w-0 rounded-2xl border-2 bg-bg px-4 text-base placeholder:text-muted ${error ? 'border-bad' : 'border-line'}`}
        />
        {side}
      </div>
      <p id={`${id}-h`} className={`mt-1 text-sm ${error ? 'font-semibold text-bad' : 'text-muted'}`}>{error || hint}</p>
    </div>
  )
}

const URL_ERROR = {
  ok: '',
  invalid: 'Địa chỉ chưa đúng. Cần bắt đầu bằng https://',
  insecure: 'Trang này chạy bằng https nên trình duyệt chặn API http. Cần địa chỉ https.',
}

export function SettingsScreen() {
  const saved = useStore(aiStore)
  const [form, setForm] = useState<AiSettings>(saved)
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ good: boolean; text: string } | null>(null)

  const urlState = checkBaseUrl(form.baseUrl, location.protocol)
  const urlError = (form.baseUrl || tried) ? URL_ERROR[urlState] : ''
  const set = (k: keyof AiSettings) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value })
    setResult(null)
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setTried(true)
    if (urlState !== 'ok' || !form.model.trim()) return
    const next = { baseUrl: normalizeBaseUrl(form.baseUrl), apiKey: form.apiKey.trim(), model: form.model.trim(), sttModel: form.sttModel.trim() }
    setForm(next)
    aiStore.set(next)
    setTesting(true)
    setResult(null)
    try {
      await chat(next, [{ role: 'user', content: 'Say "Hello!" and nothing else.' }])
      setResult({ good: true, text: 'Đã lưu và kết nối được. Bạn nói chuyện với AI được rồi.' })
    } catch (err) {
      const e = err instanceof AiError ? err : new AiError('other')
      setResult({ good: false, text: `Đã lưu, nhưng thử kết nối bị lỗi. ${ERROR_TEXT[e.kind]}${e.detail ? ` Chi tiết: ${e.detail}` : ''}` })
    } finally {
      setTesting(false)
    }
  }

  return (
    <>
      <PageTitle>Cài đặt</PageTitle>
      <form onSubmit={save} noValidate className="card space-y-5 p-5">
        <div>
          <h2 className="text-xl font-bold">API cho phần nói với AI</h2>
          <p className="mt-1 text-[15px] text-muted">Dùng được với API theo kiểu OpenAI. Phần bài học không cần API.</p>
        </div>
        <Field label="Base URL" type="url" inputMode="url" placeholder="https://api.example.com/v1" value={form.baseUrl} onChange={set('baseUrl')} error={urlError} hint="Thường kết thúc bằng /v1" />
        <Field
          label="API key"
          type={show ? 'text' : 'password'}
          value={form.apiKey}
          onChange={set('apiKey')}
          hint="Để trống nếu máy chủ của bạn không cần key."
          side={<IconButton label={show ? 'Ẩn key' : 'Hiện key'} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</IconButton>}
        />
        <Field label="Model" value={form.model} onChange={set('model')} error={tried && !form.model.trim() ? 'Nhập tên model.' : ''} hint="Chép đúng tên model từ nơi cấp API." />
        <Field label="Model nhận giọng nói (không bắt buộc)" value={form.sttModel} onChange={set('sttModel')} hint="Để trống thì dùng tính năng nhận giọng của trình duyệt." />
        <Notice>Key lưu trên máy này và chỉ gửi tới Base URL ở trên. Đừng nhập key trên máy dùng chung.</Notice>
        {result && <Notice tone={result.good ? 'good' : 'bad'}>{result.text}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" tone="listen" disabled={testing}>{testing && <LoaderCircle size={20} className="animate-spin" />}{testing ? 'Đang thử...' : 'Lưu và thử kết nối'}</Button>
          {result?.good && <Button tone="speak" onClick={() => go('ai')}>Nói với AI</Button>}
          {(isReady(saved) || saved.apiKey) && (
            <Button onClick={() => {
              if (!confirm('Xóa Base URL, key và model khỏi máy này?')) return
              aiStore.set(emptySettings)
              setForm(emptySettings)
              setTried(false)
              setResult(null)
            }}>Xóa API khỏi máy</Button>
          )}
        </div>
      </form>
      <section className="card mt-5 p-5"><InstallCard always /></section>
      <section className="mt-6 space-y-2 px-1 text-[15px] text-muted">
        <p>Tiến độ học chỉ nằm trên máy này. Xóa dữ liệu trình duyệt là mất.</p>
        <p>Truyện do AI viết. Giọng đọc kiểu Mỹ được tạo bằng máy (Kokoro).</p>
        <p>Nhận giọng của trình duyệt có thể gửi tiếng nói tới hãng làm trình duyệt để chuyển thành chữ.</p>
      </section>
    </>
  )
}
