import { useSyncExternalStore } from 'react'

export interface Store<T> {
  get(): T
  set(next: T | ((prev: T) => T)): void
  subscribe(fn: () => void): () => void
}

/** Kho dữ liệu nhỏ. Có `key` thì lưu trên máy; dữ liệu hỏng hoặc bị chặn thì dùng mặc định. */
export function createStore<T>(key: string | null, initial: T, parse?: (raw: unknown) => T): Store<T> {
  let value = initial
  if (key && parse) {
    try {
      const raw = localStorage.getItem(key)
      if (raw) value = parse(JSON.parse(raw))
    } catch {
      value = initial
    }
  }
  const subs = new Set<() => void>()
  return {
    get: () => value,
    set(next) {
      value = typeof next === 'function' ? (next as (p: T) => T)(value) : next
      if (key) {
        try {
          localStorage.setItem(key, JSON.stringify(value))
        } catch {
          // Không lưu được thì vẫn dùng tiếp trong phiên này.
        }
      }
      subs.forEach((f) => f())
    },
    subscribe(fn) {
      subs.add(fn)
      return () => subs.delete(fn)
    },
  }
}

export const useStore = <T,>(store: Store<T>) => useSyncExternalStore(store.subscribe, store.get)
