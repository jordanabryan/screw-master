import { audio, type SoundName } from '@/services/audioService'
import { haptic, type HapticKind } from '@/services/hapticsService'

export function feedback(sound: SoundName, touch?: HapticKind): void {
  audio.play(sound)
  if (touch) haptic(touch)
}
