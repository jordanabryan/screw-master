<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { mockAd } from '@/services/advertisingService'
import GameButton from './GameButton.vue'

const seconds = ref(0)
let timer = 0
watch(mockAd, (ad) => {
  window.clearInterval(timer)
  if (!ad) return
  seconds.value = 3
  timer = window.setInterval(() => {
    if (--seconds.value <= 0) window.clearInterval(timer)
  }, 1000)
})
onUnmounted(() => window.clearInterval(timer))
</script>

<template>
  <div v-if="mockAd" class="fixed inset-0 z-[90] flex flex-col items-center justify-center gap-6 bg-ink p-8 text-center text-white" role="dialog" aria-label="Simulated advert">
    <p class="font-display text-3xl">Simulated advert</p>
    <p class="max-w-64 text-white/80">Real adverts appear here once an advertising plugin is connected.</p>
    <GameButton v-if="seconds > 0" tone="white" disabled>{{ seconds }}</GameButton>
    <GameButton v-else tone="yellow" @click="mockAd?.finish(true)">{{ mockAd.kind === 'rewarded' ? 'Collect reward' : 'Continue' }}</GameButton>
    <button v-if="mockAd.kind === 'rewarded' && seconds > 0" class="min-h-11 px-4 text-white/70 underline" @click="mockAd?.finish(false)">Skip without reward</button>
  </div>
</template>
