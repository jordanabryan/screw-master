<script setup lang="ts">
import GameButton from './GameButton.vue'
import GameIcon from './GameIcon.vue'
import type { IconName } from './icons'
defineProps<{ icon: IconName; label: string }>()
</script>

<template>
  <GameButton tone="white" class="!w-12 shrink-0 !p-0" :aria-label="label"><GameIcon :name="icon" /></GameButton>
</template>
