<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import CoinBadge from '@/components/ui/CoinBadge.vue'
import GameButton from '@/components/ui/GameButton.vue'
import GameIcon from '@/components/ui/GameIcon.vue'
import GameLogo from '@/components/ui/GameLogo.vue'
import IconButton from '@/components/ui/IconButton.vue'
import StructureArt from '@/components/ui/StructureArt.vue'
import { lookFor, TOTAL_LEVELS, worldOfLevel } from '@/game/config/worlds'
import type { PanelData } from '@/game/logic/types'
import { loadLevel } from '@/levels'
import { useInventoryStore } from '@/stores/inventoryStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useProgressionStore } from '@/stores/progressionStore'

const router = useRouter()
const progression = useProgressionStore()
const player = usePlayerStore()
const inventory = useInventoryStore()
const world = computed(() => worldOfLevel(progression.currentLevel))
const look = computed(() => lookFor(world.value, inventory.theme))
const finished = computed(() => progression.starsOf(TOTAL_LEVELS) > 0)

// The next build is waiting on the bench.
const panels = ref<PanelData[]>([])
watch(() => progression.currentLevel, async (level) => (panels.value = (await loadLevel(level)).panels), { immediate: true })
</script>

<template>
  <main class="screen" :style="{ background: `linear-gradient(${look.wall[0]}, ${look.wall[1]})` }">
    <div class="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgb(0_0_0/.1)_0_2px,rgb(255_255_255/.06)_2px_4px,transparent_4px_92px)]" />
    <header class="safe-top relative z-10 flex items-center justify-between px-4">
      <CoinBadge />
      <IconButton icon="gear" label="Settings" @click="router.push('/settings')" />
    </header>

    <div class="relative flex min-h-0 flex-1 flex-col items-center gap-3 py-3">
      <GameLogo class="shrink-0" />
      <div class="min-h-0 w-full flex-1 px-4 [container-type:size]">
        <StructureArt v-if="panels.length" :panels="panels" :look="look" board :span="106" class="mx-auto aspect-[106/135] w-[min(100cqw,78.500cqh)]" />
      </div>
    </div>

    <nav class="safe-bottom relative z-10 mx-auto flex w-full max-w-md flex-col gap-3 px-5" aria-label="Main menu">
      <GameButton size="lg" class="w-full" style="animation: breathe 2.6s ease-in-out infinite" @click="router.push(finished ? '/levels' : `/play/${progression.currentLevel}`)">
        <GameIcon name="play" class="!size-7" />{{ finished ? 'Play' : `Level ${progression.currentLevel}` }}
      </GameButton>
      <GameButton tone="yellow" class="w-full" @click="router.push('/daily')">
        <GameIcon name="calendar" />Daily challenge
        <GameIcon v-if="player.dailyDone()" name="check" class="!size-5" />
        <span v-else-if="player.streak()" class="rounded-full bg-black/15 px-2.5 py-1 text-sm">{{ player.streak() }} day streak</span>
      </GameButton>
      <div class="grid grid-cols-2 gap-3">
        <GameButton tone="blue" @click="router.push('/levels')"><GameIcon name="map" />Levels</GameButton>
        <GameButton tone="white" @click="router.push('/shop')"><GameIcon name="shop" />Shop</GameButton>
      </div>
    </nav>
  </main>
</template>
