// Vitest setup shim (test-only).
//
// Node >= 26 removed the global `localStorage` (see --localstorage-file flag), which
// breaks persisted-store tests running under the jsdom environment when the code
// reads `globalThis.localStorage` (or just `localStorage`). This setup ensures a
// usable storage implementation exists on `globalThis` for tests.
//
// - If the jsdom window provides `localStorage`, alias it onto globalThis.
// - Otherwise install a minimal in-memory implementation.
// No production code is touched.

type StorageLike = Pick<
  Storage,
  'getItem' | 'setItem' | 'removeItem' | 'clear' | 'key' | 'length'
>

function installMemoryStorage(): StorageLike {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null
    },
    getItem(key: string): string | null {
      return store.has(key) ? (store.get(key) as string) : null
    },
    setItem(key: string, value: string): void {
      store.set(key, String(value))
    },
    removeItem(key: string): void {
      store.delete(key)
    },
    clear(): void {
      store.clear()
    },
  }
}

function globalStorage(): StorageLike | null {
  const globalObj = globalThis as unknown as { localStorage?: StorageLike }
  if (globalObj.localStorage) {
    return globalObj.localStorage
  }

  // jsdom's window.localStorage is the correct environment storage when present.
  const win = globalThis as unknown as { window?: { localStorage?: StorageLike } }
  if (win.window && win.window.localStorage) {
    const jsdomStorage = win.window.localStorage
    Object.defineProperty(globalObj, 'localStorage', {
      configurable: true,
      value: jsdomStorage,
      writable: true,
    })
    return jsdomStorage
  }

  const memory = installMemoryStorage()
  Object.defineProperty(globalObj, 'localStorage', {
    configurable: true,
    value: memory,
    writable: true,
  })
  return memory
}

// Ensure it exists even if a test never touches it directly.
globalStorage()
