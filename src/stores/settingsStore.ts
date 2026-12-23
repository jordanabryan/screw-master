import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { asBool, asRecord, asUnit } from './sanitise'

const prefersReducedMotion = (): boolean => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true

export const useSettingsStore = defineStore('settings', () => {
  const music = ref(true)
  const sound = ref(true)
  const haptics = ref(true)
  const musicVolume = ref(0.5)
  const soundVolume = ref(0.8)
  const reducedMotion = ref(prefersReducedMotion())

  const musicLevel = computed(() => (music.value ? musicVolume.value : 0))
  const soundLevel = computed(() => (sound.value ? soundVolume.value : 0))

  const serialise = (): unknown => ({
    music: music.value, sound: sound.value, haptics: haptics.value, musicVolume: musicVolume.value, soundVolume: soundVolume.value, reducedMotion: reducedMotion.value,
  })

  function hydrate(data: unknown): void {
    const d = asRecord(data)
    music.value = asBool(d.music, true)
    sound.value = asBool(d.sound, true)
    haptics.value = asBool(d.haptics, true)
    musicVolume.value = asUnit(d.musicVolume, 0.5)
    soundVolume.value = asUnit(d.soundVolume, 0.8)
    reducedMotion.value = asBool(d.reducedMotion, prefersReducedMotion())
  }

  return { music, sound, haptics, musicVolume, soundVolume, reducedMotion, musicLevel, soundLevel, serialise, hydrate }
})
