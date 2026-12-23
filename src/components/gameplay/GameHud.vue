<script setup lang="ts">
import CoinBadge from '@/components/ui/CoinBadge.vue'
import GameIcon from '@/components/ui/GameIcon.vue'
import IconButton from '@/components/ui/IconButton.vue'
import StarRow from '@/components/ui/StarRow.vue'

defineProps<{ hud: { title: string; remaining: number; spares: number; stars: number; trayUsed: number; tray: number } }>()
defineEmits<{ pause: [] }>()
</script>

<template>
  <div class="mx-auto flex max-w-md items-center justify-between gap-2">
    <IconButton icon="pause" label="Pause" class="pointer-events-auto" @click="$emit('pause')" />
    <div class="min-w-0 rounded-2xl bg-ink/88 px-4 py-1.5 text-center text-white">
      <h1 class="truncate font-display text-lg leading-tight">{{ hud.title }}</h1>
      <StarRow :stars="hud.stars" class="justify-center text-sm [&_.text-black\/20]:text-white/25" />
    </div>
    <CoinBadge />
  </div>
  <div class="mx-auto mt-2 flex max-w-md justify-center gap-1.5 tabular-nums">
    <span class="chip !h-8 text-sm"><GameIcon name="screw" class="!size-4.5" />{{ hud.remaining }} left</span>
    <span class="chip !h-8 text-sm" :class="{ '!bg-coral': hud.trayUsed >= hud.tray }"><GameIcon name="tray" class="!size-4.5" />Tray {{ hud.trayUsed }}/{{ hud.tray }}</span>
    <span class="chip !h-8 text-sm" :aria-label="`${hud.spares} spares used`">Spares {{ hud.spares }}</span>
  </div>
</template>
