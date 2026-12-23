import { Preferences } from '@capacitor/preferences'

export interface StorageDriver {
  get(key: string): Promise<string | null>
  set(key: string, value: string): Promise<void>
  remove(key: string): Promise<void>
}

/** Capacitor Preferences uses native storage on devices and localStorage on the web. */
export const preferencesDriver: StorageDriver = {
  get: async (key) => (await Preferences.get({ key })).value,
  set: (key, value) => Preferences.set({ key, value }),
  remove: (key) => Preferences.remove({ key }),
}

export function memoryDriver(initial: Record<string, string> = {}): StorageDriver & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    get: async (key) => data.get(key) ?? null,
    set: async (key, value) => void data.set(key, value),
    remove: async (key) => void data.delete(key),
  }
}

const PREFIX = 'screw-master:'

/** JSON storage that never throws: unreadable data is reported as missing. */
export class StorageService {
  private queue: Promise<void> = Promise.resolve()

  constructor(private readonly driver: StorageDriver) {}

  async load(key: string): Promise<unknown> {
    try {
      const raw = await this.driver.get(PREFIX + key)
      return raw === null ? null : (JSON.parse(raw) as unknown)
    } catch {
      return null
    }
  }

  /** Writes are queued so the most recent value always wins. */
  save(key: string, value: unknown): Promise<void> {
    const raw = JSON.stringify(value)
    this.queue = this.queue.then(() => this.driver.set(PREFIX + key, raw)).catch((e: unknown) => console.warn('Saving failed', e))
    return this.queue
  }
}

export const storage = new StorageService(preferencesDriver)
