import { ref } from 'vue'

export interface Toast { id: number; text: string }
export const toasts = ref<Toast[]>([])
let next = 0

export function toast(text: string): void {
  const id = ++next
  toasts.value = [...toasts.value.slice(-1), { id, text }]
  setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), 2200)
}
