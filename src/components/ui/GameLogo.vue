<script setup lang="ts">
import { WORLDS } from '@/game/config/worlds'
import type { PanelData } from '@/game/logic/types'
import StructureArt from './StructureArt.vue'

const signs: PanelData[] = [
  { shape: 'rect', kind: 'wood', x: 0, y: -13, w: 88, h: 27, rot: -3, screws: [{ x: -38, y: 2, colour: 'red' }, { x: 38, y: -2, colour: 'blue' }] },
  { shape: 'rect', kind: 'metal', x: 0, y: 14, w: 98, h: 25, rot: 2, screws: [{ x: -43.500, y: -1.500, colour: 'yellow' }, { x: 43.500, y: 1.500, colour: 'green' }] },
]
</script>

<template>
  <h1 class="relative aspect-[108/62] w-[min(88vw,400px)] font-display [container-type:inline-size]" aria-label="Screw Master">
    <StructureArt :panels="signs" :look="WORLDS[0].look" :span="108" class="absolute inset-0 size-full" />
    <span class="word top-[28.500%] -rotate-3 text-[#fff4dc]" aria-hidden="true">SCREW</span>
    <span class="word top-[72.500%] rotate-2 text-[#ffb81c]" aria-hidden="true">MASTER</span>
  </h1>
</template>

<style scoped>
.word { position: absolute; left: 50%; translate: -50% -50%; font-size: 15.2cqw; line-height: 1; letter-spacing: .02em; paint-order: stroke; -webkit-text-stroke: 1.800cqw #3a2114; filter: drop-shadow(0 .9cqw 0 rgb(40 18 5 / .55)); }
</style>
