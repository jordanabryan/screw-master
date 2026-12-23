<script setup lang="ts">
import { ICONS, type IconName } from './icons'
defineProps<{ name: IconName }>()
</script>

<template>
  <svg viewBox="0 0 24 24" fill="currentColor" class="size-6 shrink-0" aria-hidden="true" v-html="ICONS[name]" />
</template>
