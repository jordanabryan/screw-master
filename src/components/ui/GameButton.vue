<script setup lang="ts">
import { feedback } from '@/composables/useFeedback'

const { tone = 'green', size = 'md', disabled = false } = defineProps<{
  tone?: 'green' | 'yellow' | 'blue' | 'red' | 'white'
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}>()
</script>

<template>
  <button type="button" class="game-button" :class="[tone, size]" :disabled="disabled" @click="feedback('click', 'tap')">
    <slot />
  </button>
</template>

<style scoped>
.game-button {
  --face: #35b553; --top: #7ede86; --edge: #17713a; --label: #fff;
  display: inline-flex; align-items: center; justify-content: center; gap: .45em; min-height: 48px; padding: 0 1.1em;
  font-family: var(--font-display); font-size: 1.15rem; line-height: 1.05; color: var(--label); text-shadow: 0 2px 0 rgb(0 0 0 / .2);
  border-radius: 18px; background: linear-gradient(var(--top), var(--face) 55%);
  box-shadow: inset 0 2px 0 rgb(255 255 255 / .45), 0 5px 0 var(--edge), 0 9px 14px rgb(40 18 5 / .32);
  transition: transform .08s, box-shadow .08s;
}
.game-button:active:not(:disabled) { transform: translateY(4px); box-shadow: inset 0 2px 0 rgb(255 255 255 / .3), 0 1px 0 var(--edge), 0 3px 6px rgb(40 18 5 / .32); }
.game-button:disabled { filter: grayscale(.85); opacity: .62; }
.sm { min-height: 44px; font-size: 1rem; border-radius: 15px; padding: 0 .85em; }
.lg { min-height: 68px; font-size: 1.75rem; border-radius: 25px; padding: 0 1.5em; }
.yellow { --face: #ffb81c; --top: #ffdf7d; --edge: #b86f00; --label: #4a2c00; text-shadow: 0 1px 0 rgb(255 255 255 / .5); }
.blue { --face: #2f86d8; --top: #7cc0f5; --edge: #17528f; }
.red { --face: #f24a45; --top: #ff8b80; --edge: #a81f29; }
.white { --face: #fff3df; --top: #fffdf8; --edge: #cfae85; --label: var(--color-ink); text-shadow: none; }
</style>
