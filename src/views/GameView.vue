<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import GameHud from '@/components/gameplay/GameHud.vue'
import PowerUpBar from '@/components/gameplay/PowerUpBar.vue'
import SettingsToggles from '@/components/gameplay/SettingsToggles.vue'
import CoinIcon from '@/components/ui/CoinIcon.vue'
import GameButton from '@/components/ui/GameButton.vue'
import GameIcon from '@/components/ui/GameIcon.vue'
import GameModal from '@/components/ui/GameModal.vue'
import { feedback } from '@/composables/useFeedback'
import { useGame } from '@/composables/useGame'
import { toast } from '@/composables/useToast'
import { POWER_UP_INFO } from '@/game/config/economy'
import { LEVELS_PER_WORLD, TOTAL_LEVELS, worldOfLevel } from '@/game/config/worlds'
import type { GameHandle } from '@/game/createGame'
import { POWER_UPS, type PowerUp } from '@/game/logic/types'
import { ads } from '@/services/advertisingService'
import { useInventoryStore } from '@/stores/inventoryStore'
import { usePlayerStore } from '@/stores/playerStore'

/** Level 0 is the daily challenge. */
const props = defineProps<{ level: number }>()
const router = useRouter()
const player = usePlayerStore()
const inventory = useInventoryStore()

const stage = useTemplateRef<HTMLElement>('stage')
const top = useTemplateRef<HTMLElement>('top')
const bar = useTemplateRef<HTMLElement>('bar')
const handle = shallowRef<GameHandle | null>(null)
const buying = ref<PowerUp | null>(null)
const game = useGame(() => handle.value, () => ({ top: (top.value?.offsetHeight ?? 0) + 6, bottom: (bar.value?.offsetHeight ?? 0) + 12 }))
const { phase, paused, picking, stuck, stuckOpen, tip, result, hud } = game

const isLast = computed(() => props.level === TOTAL_LEVELS)
const newWorld = computed(() => (props.level > 0 && !isLast.value && props.level % LEVELS_PER_WORLD === 0 && result.value?.best ? worldOfLevel(props.level + 1) : null))
const exit = computed(() => (props.level ? '/levels' : '/'))
const unavailable = computed<PowerUp[]>(() => {
  const h = hud.value
  if (!h || phase.value !== 'playing') return [...POWER_UPS]
  return [...(h.canUndo ? [] : ['undo' as const]), ...(h.canExtend ? [] : ['extra' as const])]
})

let gone = false
onMounted(async () => {
  const { createGame } = await import('@/game/createGame')
  if (gone || !stage.value) return
  handle.value = createGame(stage.value)
  await game.load(props.level)
})
onUnmounted(() => {
  gone = true
  handle.value?.destroy()
})
watch(result, (r) => {
  if (!r) return
  for (let i = 0; i < r.stars; i++) window.setTimeout(() => !gone && feedback('star', 'tap'), 260 + i * 240)
})

async function next(): Promise<void> {
  await ads.betweenLevels(props.level, inventory.adsRemoved)
  await router.push(props.level && !isLast.value ? `/play/${props.level + 1}` : exit.value)
}

/** Uses a power-up, or offers to buy one first. */
function useOrBuy(id: PowerUp): void {
  if (inventory.powerUps[id]) game.activate(id)
  else buying.value = id
}

function buyPowerUp(): void {
  if (!buying.value) return
  if (!inventory.buyPowerUp(buying.value)) return toast('Not enough coins')
  feedback('coin', 'success')
  buying.value = null
}
</script>

<template>
  <main class="screen bg-night">
    <div ref="stage" class="absolute inset-0 touch-none" />

    <div ref="top" class="safe-top pointer-events-none absolute inset-x-0 top-0 z-10 px-3">
      <GameHud v-if="hud" :hud="hud" @pause="game.setPaused(true)" />
    </div>

    <div class="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3">
      <Transition name="pop" mode="out-in">
        <button v-if="stuck && phase === 'playing' && !stuckOpen && !picking" key="stuck" class="pointer-events-auto mx-auto mb-2 block rounded-2xl bg-coral px-4 py-2.5 font-display text-white" @click="stuckOpen = true">No moves left. See options</button>
        <p v-else-if="picking" key="pick" class="pointer-events-auto mx-auto mb-2 w-fit rounded-2xl bg-sun px-4 py-2 text-center">Tap a panel to rip it off <button class="ml-1 font-display underline" @click="game.setPicking(false)">Cancel</button></p>
        <p v-else-if="tip" key="tip" class="mx-auto mb-2 w-fit max-w-sm rounded-2xl bg-panel px-4 py-2 text-center shadow-lg">{{ tip }}</p>
      </Transition>
      <div ref="bar" class="safe-bottom pointer-events-auto pt-2">
        <PowerUpBar :active="picking ? 'crowbar' : null" :unavailable="unavailable" @use="game.activate" @buy="buying = $event" />
      </div>
    </div>

    <GameModal v-if="paused" title="Paused" @close="game.setPaused(false)">
      <div class="mb-4 border-y border-panel-edge py-1"><SettingsToggles /></div>
      <div class="grid gap-3">
        <GameButton @click="game.setPaused(false)"><GameIcon name="play" />Resume</GameButton>
        <div class="grid grid-cols-2 gap-3">
          <GameButton tone="yellow" @click="game.restart()"><GameIcon name="replay" />Restart</GameButton>
          <GameButton tone="white" @click="router.push(exit)">Leave</GameButton>
        </div>
      </div>
    </GameModal>

    <GameModal v-if="stuckOpen && hud" title="No moves left" @close="stuckOpen = false">
      <p class="mb-4 text-dim">The spare tray has no room for any screw you can reach. {{ hud.remaining }} to go.</p>
      <div class="grid gap-3">
        <GameButton v-if="hud.canUndo" tone="blue" @click="useOrBuy('undo')"><GameIcon name="undo" />Undo ({{ inventory.powerUps.undo }})</GameButton>
        <GameButton v-if="hud.canExtend" @click="useOrBuy('extra')"><GameIcon name="tray" />Bigger tray ({{ inventory.powerUps.extra }})</GameButton>
        <GameButton v-if="game.canRescue()" @click="game.rescue()"><GameIcon name="video" />Free tray space</GameButton>
        <div class="grid grid-cols-2 gap-3">
          <GameButton tone="yellow" @click="game.restart()"><GameIcon name="replay" />Restart</GameButton>
          <GameButton tone="white" @click="stuckOpen = false">See board</GameButton>
        </div>
      </div>
    </GameModal>

    <GameModal v-if="buying" :title="POWER_UP_INFO[buying].name" @close="buying = null">
      <span class="mx-auto mb-3 grid size-18 place-items-center rounded-3xl bg-sky text-white"><GameIcon :name="POWER_UP_INFO[buying].icon" class="!size-10" /></span>
      <p class="mb-4 text-dim">{{ POWER_UP_INFO[buying].about }} You have {{ player.coins.toLocaleString() }} coins.</p>
      <div class="grid gap-3">
        <GameButton tone="yellow" :disabled="player.coins < POWER_UP_INFO[buying].price" @click="buyPowerUp"><CoinIcon />Buy for {{ POWER_UP_INFO[buying].price }}</GameButton>
        <GameButton tone="white" @click="buying = null">Not now</GameButton>
      </div>
    </GameModal>

    <GameModal v-if="phase === 'complete' && result" :title="result.stars === 3 ? 'Master work!' : 'All clear!'" @close="() => {}">
      <div class="mb-1 flex justify-center gap-1" role="img" :aria-label="`${result.stars} of 3 stars`">
        <GameIcon v-for="n in 3" :key="n" name="star" class="!size-18" :class="[n <= result.stars ? 'text-sun drop-shadow-[0_4px_0_#b86f00]' : 'text-panel-edge', n === 2 ? '-translate-y-2' : '']" :style="n <= result.stars ? { animation: `star-in .45s ${0.1 + n * 0.24}s backwards` } : {}" />
      </div>
      <p class="mb-3 text-dim">{{ result.spares }} {{ result.spares === 1 ? 'spare' : 'spares' }} used<template v-if="hud && result.stars < 3">. Use {{ hud.targets.three }} or fewer for three stars</template></p>
      <p v-if="result.coins" class="mb-4 flex items-center justify-center gap-2 font-display text-2xl"><CoinIcon class="!size-8" />+{{ result.coins }}</p>
      <p v-if="!props.level" class="mb-4">{{ result.coins ? `Streak: ${player.streak()} day${player.streak() === 1 ? '' : 's'}` : 'Already completed today. Come back tomorrow!' }}</p>
      <p v-if="newWorld" class="mb-4 rounded-2xl bg-[#f7e3c4] px-4 py-3">New environment unlocked: <strong>{{ newWorld.name }}</strong></p>
      <p v-if="isLast" class="mb-4">That was the last structure. Go back for three stars on each level, or try the daily challenge.</p>
      <div class="grid gap-3">
        <GameButton size="lg" @click="next">{{ props.level && !isLast ? 'Next level' : 'Done' }}<GameIcon name="next" /></GameButton>
        <div class="grid grid-cols-2 gap-3">
          <GameButton tone="yellow" @click="game.restart()"><GameIcon name="replay" />Replay</GameButton>
          <GameButton tone="white" @click="router.push(exit)">{{ props.level ? 'Levels' : 'Menu' }}</GameButton>
        </div>
      </div>
    </GameModal>

    <div v-if="phase === 'error'" class="absolute inset-0 z-30 grid place-content-center gap-4 bg-night p-6 text-center text-white">
      <p class="font-display text-xl">This level didn’t load.</p>
      <GameButton tone="yellow" @click="game.load(props.level)">Try again</GameButton>
      <GameButton tone="white" @click="router.push(exit)">Leave</GameButton>
    </div>
  </main>
</template>
