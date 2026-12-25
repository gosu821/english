import { Eye, EyeOff, LoaderCircle, RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Field } from '../components/Field'
import { ModelField } from '../components/ModelField'
import { InstallCard } from '../components/InstallCard'
import { Button, IconButton, Notice, PageTitle } from '../components/ui'
import { AiError, aiStore, chat, checkBaseUrl, emptySettings, ERROR_TEXT, isReady, listModels, normalizeBaseUrl, type AiSettings } from '../lib/ai'
import { freeStore } from '../lib/partner'
import { go } from '../lib/route'
import { useStore } from '../lib/store'

const URL_ERROR = {
  ok: '',
  invalid: 'Địa chỉ chưa đúng. Cần bắt đầu bằng https://',
  insecure: 'Trang này chạy bằng https nên trình duyệt chặn API http. Cần địa chỉ https.',
}

export function SettingsScreen() {
  const saved = useStore(aiStore)
  const free = useStore(freeStore)
  const [form, setForm] = useState<AiSettings>(saved)
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ good: boolean; text: string } | null>(null)

  const urlState = checkBaseUrl(form.baseUrl, location.protocol)
  const urlError = (form.baseUrl || tried) ? URL_ERROR[urlState] : ''
  const [models, setModels] = useState<string[]>([])
  const [listing, setListing] = useState(false)
  const [listNote, setListNote] = useState('')
  const request = useRef<AbortController | null>(null)

  async function loadModels(cfg: AiSettings) {
    request.current?.abort()
    const ctl = (request.current = new AbortController())
    setListNote('')
    if (checkBaseUrl(cfg.baseUrl, location.protocol) !== 'ok') return setListing(false)
    setListing(true)
    try {
      const ids = await listModels({ baseUrl: cfg.baseUrl, apiKey: cfg.apiKey.trim() }, ctl.signal)
      if (ctl.signal.aborted) return
      setModels(ids)
      setListNote(`Có ${ids.length} model.`)
    } catch (e) {
      if (ctl.signal.aborted) return
      const err = e instanceof AiError ? e : new AiError('other')
      setModels([])
      setListNote(`Không lấy được danh sách, hãy gõ tên model. ${err.kind === 'address' ? '' : ERROR_TEXT[err.kind]}`)
    }
    setListing(false)
  }

  // Mở Cài đặt là lấy lại danh sách, nên model mới của API tự hiện ra.
  useEffect(() => {
    if (saved.baseUrl) void loadModels(saved)
    return () => request.current?.abort()
  }, [])

  // Chỉ tự gọi khi rời ô nhập, để key không bị gửi tới địa chỉ đang gõ dở.
  // Đổi sang máy chủ khác mà chưa đổi key thì không tự gửi key cũ đi.
  const autoLoad = () => {
    const origin = (u: string) => URL.parse(normalizeBaseUrl(u))?.origin
    if (saved.apiKey && form.apiKey === saved.apiKey && origin(form.baseUrl) !== origin(saved.baseUrl)) return
    void loadModels(form)
  }

  const set = (k: keyof AiSettings) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value })
    setResult(null)
    if (k === 'baseUrl' || k === 'apiKey') {
      request.current?.abort()
      setModels([])
      setListing(false)
      setListNote('')
    }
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
      <label className="card mb-5 flex cursor-pointer items-start gap-3 p-5">
        <input type="checkbox" checked={free} onChange={(e) => freeStore.set(e.target.checked)} className="mt-1 size-6 shrink-0 accent-listen" />
        <span>
          <span className="block font-semibold">Dùng AI miễn phí khi chưa nhập API</span>
          <span className="block text-[15px] text-muted">Dịch vụ công khai Pollinations, khoảng 45 giây 1 câu. Câu bạn nói được gửi tới họ, đừng nói chuyện riêng tư. Tắt đi thì chỉ dùng câu mẫu trong máy.</span>
        </span>
      </label>
      <form onSubmit={save} noValidate className="card space-y-5 p-5">
        <div>
          <h2 className="text-xl font-bold">API cho phần nói với AI</h2>
          <p className="mt-1 text-[15px] text-muted">Không bắt buộc. Có API riêng (kiểu OpenAI) thì nói nhanh và được sửa lỗi kỹ hơn.</p>
        </div>
        <Field label="Base URL" type="url" inputMode="url" placeholder="https://api.example.com/v1" value={form.baseUrl} onChange={set('baseUrl')} onBlur={autoLoad} error={urlError} hint="Thường kết thúc bằng /v1" />
        <Field
          label="API key"
          type={show ? 'text' : 'password'}
          value={form.apiKey}
          onChange={set('apiKey')}
          onBlur={autoLoad}
          hint="Để trống nếu máy chủ của bạn không cần key."
          side={<IconButton label={show ? 'Ẩn key' : 'Hiện key'} onClick={() => setShow(!show)}>{show ? <EyeOff /> : <Eye />}</IconButton>}
        />
        <ModelField label="Model" models={models} value={form.model} onChange={set('model')} empty="Chọn model" error={tried && !form.model.trim() ? 'Chọn hoặc nhập tên model.' : ''} hint={listNote || 'Nhập Base URL và key xong, danh sách tự hiện.'} />
        <Button disabled={listing || urlState !== 'ok'} onClick={() => void loadModels(form)} className="!min-h-11 text-sm">
          <RefreshCw size={18} className={listing ? 'animate-spin' : ''} /> {listing ? 'Đang lấy danh sách...' : 'Tải danh sách model'}
        </Button>
        <ModelField label="Model nhận giọng nói (không bắt buộc)" models={models} value={form.sttModel} onChange={set('sttModel')} empty="Dùng nhận giọng của trình duyệt" hint="Chỉ chọn model chuyển giọng thành chữ, ví dụ loại whisper." />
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
              request.current?.abort()
              setModels([])
              setListNote('')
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
