<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { usePlayerStore } from '@/stores/playerStore'
import CoinIcon from './CoinIcon.vue'

const player = usePlayerStore()
const shown = ref(player.coins)
let frame = 0

// Counts towards the new balance instead of jumping to it.
watch(() => player.coins, (target) => {
  cancelAnimationFrame(frame)
  const tick = (): void => {
    const gap = target - shown.value
    shown.value += Math.abs(gap) < 2 ? gap : Math.trunc(gap * 0.18) || Math.sign(gap)
    if (shown.value !== target) frame = requestAnimationFrame(tick)
  }
  tick()
})
onUnmounted(() => cancelAnimationFrame(frame))
</script>

<template>
  <div class="flex h-11 items-center gap-1.5 rounded-full bg-ink/85 pr-3.5 pl-2 font-display text-lg text-white tabular-nums" role="status" :aria-label="`${player.coins} coins`">
    <CoinIcon class="!size-7" /><span aria-hidden="true">{{ shown.toLocaleString() }}</span>
  </div>
</template>
