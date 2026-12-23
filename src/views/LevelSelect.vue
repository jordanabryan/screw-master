<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import { useRouter } from 'vue-router'
import GameIcon from '@/components/ui/GameIcon.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import StarRow from '@/components/ui/StarRow.vue'
import StructureArt from '@/components/ui/StructureArt.vue'
import { feedback } from '@/composables/useFeedback'
import { firstLevelOf, LEVELS_PER_WORLD, worldOfLevel, WORLDS } from '@/game/config/worlds'
import type { PanelData } from '@/game/logic/types'
import { loadShowpiece } from '@/levels'
import { useProgressionStore } from '@/stores/progressionStore'

const router = useRouter()
const progression = useProgressionStore()
const sections = useTemplateRef<HTMLElement[]>('sections')
const pictures = ref<PanelData[][]>([])
onMounted(async () => {
  sections.value?.[worldOfLevel(progression.currentLevel).id - 1]?.scrollIntoView()
  pictures.value = (await Promise.all(WORLDS.map((w) => loadShowpiece(w.id)))).map((l) => l.panels)
})

const isNext = (level: number): boolean => level === progression.currentLevel && !progression.starsOf(level)

function play(level: number): void {
  feedback('click', 'tap')
  void router.push(`/play/${level}`)
}
</script>

<template>
  <main class="screen backdrop">
    <ScreenHeader title="Levels" />
    <div class="scroll safe-bottom flex-1 px-4">
      <section v-for="w in WORLDS" :key="w.id" ref="sections" class="mx-auto mb-7 max-w-md" :aria-label="w.name">
        <div class="relative mb-3 flex h-32 items-center overflow-hidden rounded-3xl" :style="{ background: `linear-gradient(110deg, ${w.look.wall[1]} 35%, ${w.look.wall[0]})` }">
          <StructureArt v-if="pictures[w.id - 1]" :panels="pictures[w.id - 1]" :look="w.look" board class="absolute -top-8 -right-5 h-[232px] w-[180px] rotate-6" :class="{ 'opacity-45 grayscale': !progression.isWorldUnlocked(w.id) }" />
          <div class="relative max-w-[62%] pl-4 text-white [text-shadow:0_2px_4px_rgb(0_0_0/.55)]">
            <h2 class="font-display text-2xl leading-tight">{{ w.name }}</h2>
            <p class="text-sm">{{ w.tagline }}</p>
            <p class="mt-1.5 flex items-center gap-1 font-display tabular-nums">
              <template v-if="progression.isWorldUnlocked(w.id)"><GameIcon name="star" class="!size-5 text-sun" />{{ progression.worldStars(w.id) }}/{{ LEVELS_PER_WORLD * 3 }}</template>
              <template v-else><GameIcon name="lock" class="!size-5" />Finish level {{ firstLevelOf(w.id) - 1 }}</template>
            </p>
          </div>
        </div>
        <ol class="grid grid-cols-4 gap-3">
          <li v-for="n in LEVELS_PER_WORLD" :key="n">
            <button
              v-for="l in [firstLevelOf(w.id) + n - 1]" :key="l" type="button"
              class="card flex aspect-square w-full flex-col items-center justify-center gap-1 transition-transform active:scale-95 disabled:opacity-50"
              :class="{ '!bg-sun !shadow-[0_5px_0_#b86f00]': isNext(l) }" :disabled="!progression.isUnlocked(l)" :aria-label="`Level ${l}`" @click="play(l)"
            >
              <template v-if="progression.isUnlocked(l)">
                <span class="font-display text-3xl leading-none">{{ l }}</span>
                <StarRow :stars="progression.starsOf(l)" />
              </template>
              <GameIcon v-else name="lock" class="text-dim" />
            </button>
          </li>
        </ol>
      </section>
    </div>
  </main>
</template>
