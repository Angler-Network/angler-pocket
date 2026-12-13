import { describe, expect, it } from 'vitest'

import { FOREGROUND_ALERT_BEHAVIOR } from './foreground-behavior'

describe('FOREGROUND_ALERT_BEHAVIOR', () => {
  // A silent handler hid every alert while the app was open, the test alert too: Android drops down only a
  // notification that may make a sound.
  it('shows an alert as a banner, with its sound, while the app is open', () => {
    expect(FOREGROUND_ALERT_BEHAVIOR).toMatchObject({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
    })
  })
})
