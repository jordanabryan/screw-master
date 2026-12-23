/** Helpers for reading saved data that may be missing, outdated or corrupted. */
export const asRecord = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
export const asCount = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : fallback)
export const asBool = (v: unknown, fallback: boolean): boolean => (typeof v === 'boolean' ? v : fallback)
export const asUnit = (v: unknown, fallback: number): number => (typeof v === 'number' && v >= 0 && v <= 1 ? v : fallback)
export const asString = (v: unknown, fallback: string): string => (typeof v === 'string' ? v : fallback)
export const asListOf = <T extends string>(v: unknown, allowed: readonly T[]): T[] => (Array.isArray(v) ? allowed.filter((a) => v.includes(a)) : [])
