import { describe, expect, it } from 'vitest'

import { APP_ICON_FILE, APP_ICON_PATH } from './identity'

/**
 * How the Fake Wallet of Mobile Wallet Adapter builds the icon address: `Uri.withAppendedPath(identityUri, icon.encodedPath)`.
 * `appendEncodedSegment` of Android puts "/" in front of the segment when the path is empty, and nothing in front when the
 * path ends with "/".
 * https://android.googlesource.com/platform/frameworks/base/+/refs/heads/android15-release/core/java/android/net/Uri.java#2236
 * https://github.com/solana-mobile/mobile-wallet-adapter/blob/6dd6f876ca97b6a7b0c56f064c0c3b85ced9c3fd/android/fakewallet/src/main/java/com/solana/mobilewalletadapter/fakewallet/ui/authorizedapp/SignInFragment.kt#L57-L61
 */
function walletIconAddress(identityUri: string, icon: string): string {
  const path = new URL(identityUri).pathname.replace(/^\/$/, '')
  const separator = path.endsWith('/') ? '' : '/'
  return `${new URL(identityUri).origin}${path}${separator}${icon}`
}

describe('the app icon in the identity', () => {
  it('is joined by a wallet to the address that the backend serves', () => {
    const origin = 'https://api.example.com'
    expect(walletIconAddress(origin, APP_ICON_FILE)).toBe(`${origin}${APP_ICON_PATH}`)
  })

  it('would be joined with a double slash if it started with one', () => {
    expect(walletIconAddress('https://api.example.com', APP_ICON_PATH)).toBe('https://api.example.com//app-icon.png')
  })

  it('is a relative reference: the client of Mobile Wallet Adapter refuses an absolute one', () => {
    expect(APP_ICON_FILE).not.toMatch(/^([a-z][a-z0-9+.-]*:|\/)/i)
  })
})
