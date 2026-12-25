import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

export function Field({ label, hint, error, side, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; side?: ReactNode }) {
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
