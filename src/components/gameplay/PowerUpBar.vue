<script setup lang="ts">
import GameIcon from '@/components/ui/GameIcon.vue'
import { POWER_UP_INFO } from '@/game/config/economy'
import { POWER_UPS, type PowerUp } from '@/game/logic/types'
import { useInventoryStore } from '@/stores/inventoryStore'

defineProps<{ active: PowerUp | null; unavailable: PowerUp[] }>()
const emit = defineEmits<{ use: [id: PowerUp]; buy: [id: PowerUp] }>()
const inventory = useInventoryStore()
</script>

<template>
  <div class="mx-auto grid max-w-md grid-cols-5 gap-2">
    <button
      v-for="id in POWER_UPS" :key="id" type="button" class="power" :class="{ active: active === id }" :disabled="unavailable.includes(id)"
      :aria-label="`${POWER_UP_INFO[id].name}, ${inventory.powerUps[id]} left`" @click="inventory.powerUps[id] ? emit('use', id) : emit('buy', id)"
    >
      <GameIcon :name="POWER_UP_INFO[id].icon" class="!size-7" /><span class="text-[.75rem] leading-none">{{ POWER_UP_INFO[id].short }}</span>
      <span class="absolute -top-1.5 -right-1 grid h-6 min-w-6 place-items-center rounded-full border-2 border-white px-1 text-sm leading-none text-white tabular-nums" :class="inventory.powerUps[id] ? 'bg-ink' : 'bg-leaf'">{{ inventory.powerUps[id] || '+' }}</span>
    </button>
  </div>
</template>

<style scoped>
.power { position: relative; display: flex; height: 60px; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border-radius: 16px; background: linear-gradient(#fffdf8, #f7e3c4); color: var(--color-ink); font-weight: 700; box-shadow: 0 4px 0 #bd9562, 0 8px 12px rgb(40 18 5 / .35); transition: transform .08s, box-shadow .08s; }
.power:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 #bd9562; }
.power:disabled { color: #a68c70; background: #e3d0b5; }
.power.active { background: linear-gradient(#ffe08a, #ffb81c); box-shadow: 0 4px 0 #b86f00, 0 0 0 3px #fff; }
</style>
