<script setup lang="ts">
import { useId } from 'vue'
import { feedback } from '@/composables/useFeedback'

defineProps<{ label: string; note?: string }>()
const on = defineModel<boolean>({ required: true })
const id = useId()
</script>

<template>
  <div class="flex min-h-14 items-center justify-between gap-4 text-left">
    <span><span :id="id" class="text-lg">{{ label }}</span><span v-if="note" class="block text-sm text-dim">{{ note }}</span></span>
    <button
      type="button" role="switch" :aria-checked="on" :aria-labelledby="id" class="relative h-9 w-16 shrink-0 rounded-full transition-colors before:absolute before:-inset-2"
      :class="on ? 'bg-leaf' : 'bg-[#bda68e]'" @click="on = !on, feedback('click', 'tap')"
    >
      <span class="absolute top-1 left-1 size-7 rounded-full bg-white shadow transition-transform" :class="{ 'translate-x-7': on }" />
    </button>
  </div>
</template>
