<script setup lang="ts">
import { onMounted, onUnmounted, watchEffect } from 'vue'
import MockAd from '@/components/ui/MockAd.vue'
import { toasts } from '@/composables/useToast'
import { audio } from '@/services/audioService'
import { setHapticsEnabled } from '@/services/hapticsService'
import { useSettingsStore } from '@/stores/settingsStore'

const settings = useSettingsStore()
watchEffect(() => audio.setLevels(settings.musicLevel, settings.soundLevel))
watchEffect(() => setHapticsEnabled(settings.haptics))

const unlock = (): void => audio.unlock()
const onVisibility = (): void => (document.hidden ? audio.suspend() : audio.resume())
onMounted(() => {
  window.addEventListener('pointerup', unlock)
  window.addEventListener('keydown', unlock)
  document.addEventListener('visibilitychange', onVisibility)
})
onUnmounted(() => {
  window.removeEventListener('pointerup', unlock)
  window.removeEventListener('keydown', unlock)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <div class="relative h-full overflow-hidden" :class="{ calm: settings.reducedMotion }">
    <RouterView v-slot="{ Component, route }">
      <Transition name="screen"><component :is="Component" :key="route.path" /></Transition>
    </RouterView>
    <div class="pointer-events-none fixed inset-x-0 bottom-36 z-[80] flex flex-col items-center gap-2" role="status" aria-live="polite">
      <TransitionGroup name="pop"><p v-for="t in toasts" :key="t.id" class="max-w-[86%] rounded-full bg-ink px-5 py-2.5 text-center text-white shadow-xl">{{ t.text }}</p></TransitionGroup>
    </div>
    <MockAd />
  </div>
</template>
