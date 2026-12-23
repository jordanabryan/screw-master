import { computed, nextTick, onUnmounted, ref, shallowRef, triggerRef } from 'vue'
import { ECONOMY } from '@/game/config/economy'
import { lookFor, worldOfLevel, WORLDS } from '@/game/config/worlds'
import type { GameHandle } from '@/game/createGame'
import type { GameEvent, Refusal } from '@/game/logic/rules'
import { starsFor, starTargets, type Stars } from '@/game/logic/scoring'
import { GameSession, MAX_EXTRA_TRAY } from '@/game/logic/session'
import type { LevelData, PowerUp } from '@/game/logic/types'
import type { SceneCue } from '@/game/scene/ScrewScene'
import { loadDaily, loadLevel } from '@/levels'
import { TIPS } from '@/levels/tips'
import { ads } from '@/services/advertisingService'
import { dayKey } from '@/services/dates'
import type { HapticKind } from '@/services/hapticsService'
import { useInventoryStore } from '@/stores/inventoryStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useProgressionStore } from '@/stores/progressionStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { feedback } from './useFeedback'
import { toast } from './useToast'

export type GamePhase = 'loading' | 'playing' | 'finishing' | 'complete' | 'error'
export interface LevelResult { stars: Stars; coins: number; spares: number; best: boolean }

const TOUCH: Partial<Record<SceneCue, HapticKind>> = {
  unscrew: 'tap', shut: 'success', refuse: 'bump', cap: 'tap', unlock: 'success', rust: 'bump', magnet: 'bump', wood: 'bump', metal: 'bump', glass: 'bump', heavy: 'bump',
}

const REASONS: Record<Refusal, string> = {
  blocked: 'A panel is in the way',
  heavy: 'Clear everything resting on this heavy plate first',
  locked: 'Locked. Take out the screw with the key',
  rusted: 'Rusted in. Remove this panel’s other screws first',
  partner: 'Its magnetic partner is still stuck',
  full: 'No room in the spare tray',
}

/** The board should never be able to hold up the results screen. */
const FINALE_LIMIT = 4000

/** Connects one GameSession to the renderer, the stores and the interface. */
export function useGame(handle: () => GameHandle | null, insets: () => { top: number; bottom: number }) {
  const player = usePlayerStore()
  const inventory = useInventoryStore()
  const progression = useProgressionStore()
  const settings = useSettingsStore()

  const phase = ref<GamePhase>('loading')
  const paused = ref(false)
  const picking = ref(false)
  /** No legal move is left. The player can still spend power-ups. */
  const stuck = ref(false)
  const stuckOpen = ref(false)
  const tip = ref('')
  const result = ref<LevelResult | null>(null)
  /** Re-triggered after every change; the session itself is not made reactive. */
  const session = shallowRef<GameSession | null>(null)
  let levelId = 0
  let source: LevelData | null = null
  let attempt = 0
  let rescued = false

  const hud = computed(() => {
    const s = session.value
    if (!s) return null
    const screws = s.level.screws.length
    return {
      title: levelId === 0 ? 'Daily challenge' : `Level ${levelId}`,
      remaining: s.remaining,
      spares: s.state.spares,
      targets: starTargets(s.data.par, screws),
      stars: starsFor(s.data.par, screws, s.state.spares),
      trayUsed: s.trayUsed,
      tray: s.tray,
      canUndo: s.canUndo,
      canExtend: s.extra < MAX_EXTRA_TRAY,
    }
  })

  async function load(id: number): Promise<void> {
    const mine = ++attempt
    phase.value = 'loading'
    levelId = id
    try {
      const data = id === 0 ? await loadDaily(dayKey()) : await loadLevel(id)
      if (mine !== attempt) return
      source = data
      await restart()
    } catch (e) {
      console.error(e)
      if (mine === attempt) phase.value = 'error'
    }
  }

  async function restart(): Promise<void> {
    if (!source) return
    const mine = ++attempt
    rescued = false
    paused.value = stuck.value = stuckOpen.value = picking.value = false
    result.value = null
    tip.value = TIPS[levelId] ?? ''
    const s = new GameSession(source)
    session.value = s
    phase.value = 'loading'
    // The board is fitted around the HUD, so the HUD has to be on screen first.
    await Promise.all([nextTick(), document.fonts.load('700 16px "Rubik Variable"').catch(() => undefined)])
    if (mine !== attempt) return
    const world = levelId ? worldOfLevel(levelId) : WORLDS[Math.floor(Date.now() / 86_400_000) % WORLDS.length]
    handle()?.start({
      session: s, look: lookFor(world, inventory.theme), insets, calm: settings.reducedMotion,
      onTap: tap, onPickPanel: pickPanel,
      onCue: (cue) => feedback(cue, TOUCH[cue]),
      onReady: () => {
        if (mine !== attempt || phase.value !== 'loading') return
        phase.value = 'playing'
        // The very first level points at its first screw.
        if (levelId === 1) handle()?.scene.showHint(s.data.solution[0])
      },
    })
  }

  function tap(id: number): void {
    const s = session.value
    if (!s || phase.value !== 'playing' || paused.value) return
    const events = s.remove(id)
    // Popping a cap is free, but only once the screw could otherwise come out.
    if (s.isCapped(id) && (typeof events !== 'string' || events === 'full' || events === 'partner')) {
      if (typeof events !== 'string') s.undo()
      s.uncap(id)
      handle()?.scene.popCap(id)
      return
    }
    if (typeof events === 'string') {
      handle()?.scene.refuse(id, events)
      return toast(REASONS[events])
    }
    apply(events)
  }

  function apply(events: GameEvent[]): void {
    const s = session.value!
    triggerRef(session)
    handle()?.scene.play(events)
    if (s.won) return void finish()
    checkStuck()
  }

  function checkStuck(): void {
    const was = stuck.value
    stuck.value = session.value!.stuck
    if (!stuck.value) stuckOpen.value = false
    if (!stuck.value || was) return
    const mine = attempt
    window.setTimeout(() => {
      if (mine !== attempt || !stuck.value || phase.value !== 'playing') return
      feedback('fail', 'failure')
      stuckOpen.value = true
    }, 900)
  }

  async function finish(): Promise<void> {
    const s = session.value!
    const mine = attempt
    phase.value = 'finishing'
    stuck.value = false
    const spares = s.state.spares
    const stars = starsFor(s.data.par, s.level.screws.length, spares)
    let coins: number
    let best = false
    if (levelId === 0) coins = player.completeDaily()
    else {
      const before = progression.record(levelId, stars)
      best = stars > before
      coins = (before ? ECONOMY.replay : ECONOMY.firstClear) + Math.max(0, stars - before) * ECONOMY.perNewStar
      player.earn(coins)
    }
    // Progress is already saved, so leaving during the finale loses nothing.
    const scene = handle()?.scene
    const limit = new Promise<void>((resolve) => window.setTimeout(resolve, FINALE_LIMIT))
    await Promise.race([scene?.settled(), limit])
    if (mine !== attempt) return
    feedback('complete', 'success')
    await Promise.race([scene?.celebrate(), limit])
    if (mine !== attempt) return
    result.value = { stars, coins, spares, best }
    phase.value = 'complete'
  }

  /** Charges for a power-up only once its effect has been applied. */
  function spent(id: PowerUp): void {
    inventory.consume(id)
    feedback('power', 'success')
  }

  function setPicking(on: boolean): void {
    picking.value = on
    handle()?.scene.setPicking(on)
  }

  function extendTray(): boolean {
    if (!session.value?.addTraySpace()) return false
    triggerRef(session)
    handle()?.scene.addTraySpace()
    checkStuck()
    return true
  }

  function activate(id: PowerUp): void {
    const s = session.value
    if (!s || phase.value !== 'playing' || inventory.powerUps[id] <= 0) return
    if (picking.value) {
      setPicking(false)
      if (id === 'crowbar') return
    }
    switch (id) {
      case 'hint': {
        const next = s.hint()
        if (next === null) return toast('No way through from here. Try undo or a bigger tray')
        spent(id)
        handle()?.scene.showHint(next)
        return
      }
      case 'undo':
        if (!s.undo()) return toast('Nothing to undo')
        inventory.consume(id)
        feedback('undo', 'tap')
        triggerRef(session)
        handle()?.scene.rebuild({ redraw: false })
        return checkStuck()
      case 'extra':
        if (!extendTray()) return toast('The tray is as big as it gets')
        return spent(id)
      case 'auto': {
        const events = s.autoRemove()
        if (!events) return toast('Nothing the drill can reach')
        spent(id)
        return apply(events)
      }
      case 'crowbar':
        stuckOpen.value = false
        return setPicking(true)
    }
  }

  function pickPanel(panel: number): void {
    const events = phase.value === 'playing' ? session.value?.removePanel(panel) : null
    setPicking(false)
    if (!events) return
    spent('crowbar')
    apply(events)
  }

  /** One free tray space per attempt in return for an advert. */
  async function rescue(): Promise<void> {
    const mine = attempt
    if (rescued || !(await ads.rewarded()) || mine !== attempt) return
    rescued = true
    if (extendTray()) feedback('power', 'success')
  }

  function setPaused(on: boolean): void {
    if (on && phase.value !== 'playing') return
    paused.value = on
    handle()?.setPaused(on)
  }

  const onHide = (): void => void (document.hidden && setPaused(true))
  document.addEventListener('visibilitychange', onHide)
  onUnmounted(() => {
    attempt++
    document.removeEventListener('visibilitychange', onHide)
  })

  return {
    phase, paused, picking, stuck, stuckOpen, tip, result, hud, session,
    load, restart, activate, setPicking, setPaused, rescue,
    canRescue: () => !rescued && ads.rewardedAvailable && (hud.value?.canExtend ?? false),
  }
}
