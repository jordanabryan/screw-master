import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

export type HapticKind = 'tap' | 'bump' | 'success' | 'failure'

let enabled = true
export const setHapticsEnabled = (on: boolean): void => void (enabled = on)

export function haptic(kind: HapticKind): void {
  if (!enabled) return
  const run =
    kind === 'success' ? Haptics.notification({ type: NotificationType.Success })
    : kind === 'failure' ? Haptics.notification({ type: NotificationType.Error })
    : Haptics.impact({ style: kind === 'bump' ? ImpactStyle.Medium : ImpactStyle.Light })
  // Devices without a vibration motor reject; feedback is optional.
  run.catch(() => undefined)
}
