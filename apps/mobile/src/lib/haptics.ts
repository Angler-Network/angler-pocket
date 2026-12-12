import * as Haptics from 'expo-haptics'

/** A light tap for a small confirmed action such as Follow. A device without a vibrator ignores it. */
export function lightHaptic(): void {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined)
}
