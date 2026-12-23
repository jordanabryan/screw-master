<script setup lang="ts">
import { ref } from 'vue'
import GameButton from '@/components/ui/GameButton.vue'
import GameModal from '@/components/ui/GameModal.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import SettingsToggles from '@/components/gameplay/SettingsToggles.vue'
import { toast } from '@/composables/useToast'
import { resetProgress } from '@/stores/persistence'

const confirming = ref(false)
function reset(): void {
  resetProgress()
  confirming.value = false
  toast('Progress reset')
}
</script>

<template>
  <main class="screen backdrop">
    <ScreenHeader title="Settings" />
    <div class="scroll safe-bottom flex-1 px-4">
      <div class="mx-auto max-w-md">
        <div class="card px-5 py-3"><SettingsToggles /></div>
        <button class="mx-auto mt-6 block min-h-12 px-4 text-white/80 underline" @click="confirming = true">Reset progress</button>
      </div>
    </div>
    <GameModal v-if="confirming" title="Start again?" @close="confirming = false">
      <p class="mb-5 text-dim">This clears your stars, coins, power-ups and themes. It can’t be undone.</p>
      <div class="grid gap-3">
        <GameButton tone="red" @click="reset">Reset progress</GameButton>
        <GameButton tone="white" @click="confirming = false">Keep playing</GameButton>
      </div>
    </GameModal>
  </main>
</template>
