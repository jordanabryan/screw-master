<script setup lang="ts">
import GameIcon from './GameIcon.vue'
defineProps<{ stars: number }>()
</script>

<template>
  <span class="flex" role="img" :aria-label="`${stars} of 3 stars`">
    <GameIcon v-for="n in 3" :key="n" name="star" class="!size-[1.1em]" :class="n <= stars ? 'text-sun' : 'text-black/20'" />
  </span>
</template>
