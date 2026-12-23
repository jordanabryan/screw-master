<script setup lang="ts">
import ToggleRow from '@/components/ui/ToggleRow.vue'
import { useSettingsStore } from '@/stores/settingsStore'
const settings = useSettingsStore()
</script>

<template>
  <ToggleRow v-model="settings.sound" label="Sound effects" />
  <ToggleRow v-model="settings.music" label="Music" />
  <ToggleRow v-model="settings.haptics" label="Vibration" />
  <ToggleRow v-model="settings.reducedMotion" label="Reduce motion" />
</template>
