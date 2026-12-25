import { useId, useState } from 'react'
import { Field } from './Field'

const OTHER = '__other__'

/** Ô chọn model từ danh sách của API. Chưa có danh sách, hoặc muốn tên khác, thì gõ tay. */
export function ModelField({ label, models, value, onChange, empty, hint, error }: {
  label: string
  models: string[]
  value: string
  onChange: (e: { target: { value: string } }) => void
  empty: string
  hint: string
  error?: string
}) {
  const id = useId()
  const [typing, setTyping] = useState(false)
  if (!models.length || typing) {
    return (
      <Field
        label={label}
        value={value}
        onChange={onChange}
        hint={hint}
        error={error}
        side={models.length > 0 && <button type="button" onClick={() => setTyping(false)} className="min-h-12 shrink-0 rounded-2xl px-2 text-sm font-semibold text-listen-ink">Danh sách</button>}
      />
    )
  }
  return (
    <div>
      <label htmlFor={id} className="block font-semibold">{label}</label>
      <select
        id={id}
        value={value}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-h`}
        onChange={(e) => (e.target.value === OTHER ? setTyping(true) : onChange(e))}
        className={`mt-1.5 min-h-12 w-full min-w-0 rounded-2xl border-2 bg-bg px-3 text-base ${error ? 'border-bad' : 'border-line'}`}
      >
        <option value="">{empty}</option>
        {value && !models.includes(value) && <option value={value}>{value}</option>}
        {models.map((m) => <option key={m} value={m}>{m}</option>)}
        <option value={OTHER}>Gõ tên khác...</option>
      </select>
      <p id={`${id}-h`} className={`mt-1 text-sm ${error ? 'font-semibold text-bad' : 'text-muted'}`}>{error || hint}</p>
    </div>
  )
}
