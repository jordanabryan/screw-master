<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, useTemplateRef } from 'vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const panel = useTemplateRef<HTMLElement>('panel')
let returnTo: HTMLElement | null = null

onMounted(async () => {
  returnTo = document.activeElement instanceof HTMLElement ? document.activeElement : null
  await nextTick()
  panel.value?.focus()
})
onUnmounted(() => returnTo?.focus({ preventScroll: true }))

/** Keeps keyboard focus inside the dialog. */
function trap(e: KeyboardEvent): void {
  const items = [...(panel.value?.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href]') ?? [])]
  if (!items.length) return
  const edge = e.shiftKey ? items[0] : items[items.length - 1]
  if (document.activeElement !== edge && document.activeElement !== panel.value) return
  e.preventDefault()
  ;(e.shiftKey ? items[items.length - 1] : items[0]).focus()
}
</script>

<template>
  <div class="absolute inset-0 z-40 grid place-items-center bg-[#1c0f08]/70 p-5" @click.self="emit('close')">
    <Transition name="pop" appear>
      <section
        ref="panel" tabindex="-1" role="dialog" aria-modal="true" :aria-label="title"
        class="card scroll max-h-[88%] w-full max-w-[370px] p-5 text-center outline-none" @keydown.esc="emit('close')" @keydown.tab="trap"
      >
        <h2 class="mb-3 font-display text-[1.75rem] leading-tight text-ink">{{ title }}</h2>
        <slot />
      </section>
    </Transition>
  </div>
</template>
