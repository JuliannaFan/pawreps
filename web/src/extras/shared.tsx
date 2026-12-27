import { useState, type ReactNode } from 'react'

export type Props = { completions: number; streak: number; petName: string; petImage: string; earned: number }
export function Page({
  label,
  title,
  description,
  children,
}: {
  label: string
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <section className="px-page">
      <div className="px-intro">
        <div className="eyebrow">{label}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </section>
  )
}

export function useLocal<T>(key: string, init: T, validate: (v: T) => boolean) {
  const [warning, setWarning] = useState('')
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || 'null')
      return saved && validate(saved) ? (saved as T) : init
    } catch {
      return init
    }
  })
  function save(next: T) {
    setValue(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setWarning('')
    } catch {
      setWarning('Storage unavailable. Changes will last until you leave this page.')
    }
  }
  return [value, save, warning] as const
}
export const numberText = (n: number) => n.toLocaleString('en-US')
export const rm = (n: number) =>
  (n < 0 ? '−' : '') +
  'RM' +
  Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
