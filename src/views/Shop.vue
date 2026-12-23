<script setup lang="ts">
import { ref } from 'vue'
import CoinIcon from '@/components/ui/CoinIcon.vue'
import GameButton from '@/components/ui/GameButton.vue'
import GameIcon from '@/components/ui/GameIcon.vue'
import ScreenHeader from '@/components/ui/ScreenHeader.vue'
import StructureArt from '@/components/ui/StructureArt.vue'
import { feedback } from '@/composables/useFeedback'
import { toast } from '@/composables/useToast'
import { ECONOMY, POWER_UP_INFO } from '@/game/config/economy'
import { PRODUCTS, type Product } from '@/game/config/monetisation'
import { THEMES, WORLDS, type ThemeId } from '@/game/config/worlds'
import { POWER_UPS, type PanelData, type PowerUp } from '@/game/logic/types'
import { ads } from '@/services/advertisingService'
import { purchases } from '@/services/purchaseService'
import { useInventoryStore } from '@/stores/inventoryStore'
import { usePlayerStore } from '@/stores/playerStore'

const TABS = ['Power-ups', 'Themes', 'Coins'] as const
const tab = ref<(typeof TABS)[number]>('Power-ups')
const player = usePlayerStore()
const inventory = useInventoryStore()
const busy = ref(false)

const sample: PanelData[] = [
  { shape: 'rect', kind: 'wood', x: 0, y: -9, w: 58, h: 16, screws: [{ x: -21, y: 0, colour: 'red' }, { x: 21, y: 0, colour: 'teal' }] },
  { shape: 'rect', kind: 'metal', x: 4, y: 4, w: 52, h: 14, rot: 32, screws: [{ x: -16, y: -10, colour: 'yellow' }, { x: 16, y: 10, colour: 'purple' }] },
]

function buyPowerUp(id: PowerUp): void {
  if (inventory.buyPowerUp(id)) feedback('coin', 'success')
  else toast('Not enough coins')
}

function chooseTheme(id: ThemeId): void {
  if (!inventory.owns(id)) {
    if (!inventory.buyTheme(id)) return toast('Not enough coins')
    feedback('coin', 'success')
  }
  inventory.selectTheme(id)
}

const owned = (p: Product): boolean => (p.removesAds === true && inventory.adsRemoved) || (p.allThemes === true && inventory.themePack)

async function buy(p: Product): Promise<void> {
  busy.value = true
  const outcome = await purchases.buy(p.id)
  busy.value = false
  if (outcome === 'failed') return toast('Purchase failed. You have not been charged')
  if (outcome !== 'purchased') return
  inventory.grant(p)
  feedback('coin', 'success')
}

async function restore(): Promise<void> {
  busy.value = true
  const ids = await purchases.restore()
  busy.value = false
  for (const p of PRODUCTS) if (ids.includes(p.id)) inventory.grant(p, true)
  toast(ids.length ? 'Purchases restored' : 'Nothing to restore')
}

async function watchAd(): Promise<void> {
  if (!(await ads.rewarded())) return
  player.earn(ECONOMY.rewardedCoins)
  feedback('coin', 'success')
}
</script>

<template>
  <main class="screen backdrop">
    <ScreenHeader title="Shop" />
    <div class="mx-auto mb-4 grid w-[calc(100%-2rem)] max-w-md grid-cols-3 gap-1 rounded-2xl bg-ink/70 p-1" role="tablist">
      <button v-for="t in TABS" :key="t" type="button" role="tab" :aria-selected="tab === t" class="min-h-11 rounded-xl font-display transition-colors" :class="tab === t ? 'bg-panel text-ink' : 'text-white/80'" @click="tab = t, feedback('click', 'tap')">{{ t }}</button>
    </div>
    <div class="scroll safe-bottom flex-1 px-4">
      <ul v-if="tab === 'Power-ups'" class="mx-auto grid max-w-md gap-4">
        <li v-for="id in POWER_UPS" :key="id" class="card flex items-center gap-3 p-3">
          <span class="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-sky text-white"><GameIcon :name="POWER_UP_INFO[id].icon" class="!size-8" /><span class="absolute -right-1.5 -bottom-1.5 min-w-6 rounded-full bg-ink px-1.5 text-center text-sm tabular-nums">{{ inventory.powerUps[id] }}</span></span>
          <span class="flex-1"><span class="block font-display text-lg leading-tight">{{ POWER_UP_INFO[id].name }}</span><span class="text-sm text-dim">{{ POWER_UP_INFO[id].about }}</span></span>
          <GameButton size="sm" tone="yellow" class="shrink-0" :disabled="player.coins < POWER_UP_INFO[id].price" :aria-label="`Buy for ${POWER_UP_INFO[id].price} coins`" @click="buyPowerUp(id)"><CoinIcon class="!size-5" />{{ POWER_UP_INFO[id].price }}</GameButton>
        </li>
      </ul>

      <ul v-else-if="tab === 'Themes'" class="mx-auto grid max-w-md grid-cols-2 gap-4 pb-2">
        <li v-for="t in THEMES" :key="t.id" class="card flex flex-col gap-2 p-3 text-center">
          <span class="grid place-items-center rounded-2xl p-2" :style="{ background: `linear-gradient(${(t.look ?? WORLDS[0].look).wall.join()})` }"><StructureArt :panels="sample" :look="t.look ?? WORLDS[0].look" board :span="70" class="aspect-[4/3] w-full" /></span>
          <span class="flex-1"><span class="block font-display text-lg leading-tight">{{ t.name }}</span><span class="text-sm text-dim">{{ t.about }}</span></span>
          <GameButton v-if="inventory.theme === t.id" size="sm" tone="white" disabled><GameIcon name="check" class="!size-4" />In use</GameButton>
          <GameButton v-else-if="inventory.owns(t.id)" size="sm" @click="chooseTheme(t.id)">Use</GameButton>
          <GameButton v-else size="sm" tone="yellow" :disabled="player.coins < t.price" @click="chooseTheme(t.id)"><CoinIcon class="!size-5" />{{ t.price.toLocaleString() }}</GameButton>
        </li>
      </ul>

      <div v-else class="mx-auto grid max-w-md gap-4">
        <div v-if="ads.rewardedAvailable" class="card flex items-center gap-3 p-3">
          <span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-leaf text-white"><GameIcon name="video" class="!size-8" /></span>
          <span class="flex-1"><span class="block font-display text-lg leading-tight">Free coins</span><span class="text-sm text-dim">Watch an advert for {{ ECONOMY.rewardedCoins }} coins</span></span>
          <GameButton size="sm" class="shrink-0" @click="watchAd">Watch</GameButton>
        </div>
        <template v-if="purchases.available">
          <div v-for="p in PRODUCTS" :key="p.id" class="card flex items-center gap-3 p-3">
            <span class="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#f7e3c4]"><CoinIcon v-if="p.coins" class="!size-9" /><GameIcon v-else :name="p.removesAds ? 'close' : 'star'" class="!size-7" :class="p.removesAds ? 'text-coral' : 'text-sky'" /></span>
            <span class="flex-1"><span class="block font-display text-lg leading-tight">{{ p.name }}</span><span class="text-sm text-dim">{{ p.about }}</span></span>
            <GameButton size="sm" tone="yellow" class="shrink-0" :disabled="busy || owned(p)" @click="buy(p)">{{ owned(p) ? 'Owned' : (purchases.price(p.id) ?? 'Test') }}</GameButton>
          </div>
          <p v-if="purchases.simulated" class="text-center text-sm text-white/80">Development build: purchases are simulated and free.</p>
          <button class="min-h-11 text-white/80 underline" :disabled="busy" @click="restore">Restore purchases</button>
        </template>
        <p v-if="!purchases.available && !ads.rewardedAvailable" class="card p-5 text-center text-dim">Coin packs aren’t available yet. Earn coins by finishing levels and the daily challenge.</p>
      </div>
    </div>
  </main>
</template>
