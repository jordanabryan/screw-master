<script setup lang="ts">
import { useRouter } from 'vue-router'
import CoinBadge from './CoinBadge.vue'
import IconButton from './IconButton.vue'

const { to = '/' } = defineProps<{ title: string; to?: string }>()
const router = useRouter()
</script>

<template>
  <header class="safe-top relative z-10 flex items-center gap-3 px-4 pb-3">
    <IconButton icon="back" label="Back" @click="router.push(to)" />
    <h1 class="flex-1 truncate font-display text-[1.6rem] leading-none text-white">{{ title }}</h1>
    <CoinBadge />
  </header>
</template>
