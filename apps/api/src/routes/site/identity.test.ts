import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

import { loadIdentityFiles, parseAssetLinks } from './identity-files'
import { identityRoutes } from './identity'

const APP_JSON = fileURLToPath(new URL('../../../../mobile/app.json', import.meta.url))
const ICON_MAX_BYTES = 64 * 1024

const app = identityRoutes(loadIdentityFiles())

describe('app identity', () => {
  // A wallet that cannot match the package name of the installed app shows "Verification failed".
  it('serves the asset links of the package that app.json builds, as JSON', async () => {
    const response = await app.request('/.well-known/assetlinks.json')
    const [statement] = parseAssetLinks(await response.json())
    const { expo } = JSON.parse(readFileSync(APP_JSON, 'utf8')) as { expo: { android: { package: string } } }

    expect(response.status).toBe(200)
    // The Fake Wallet compares the whole header with "application/json": a charset would fail it.
    expect(response.headers.get('content-type')).toBe('application/json')
    expect(statement?.target.package_name).toBe(expo.android.package)
  })

  it('serves the icon as a small PNG', async () => {
    const response = await app.request('/app-icon.png')
    const bytes = new Uint8Array(await response.arrayBuffer())

    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('image/png')
    expect(bytes.length).toBeLessThan(ICON_MAX_BYTES)
  })

  it('refuses a certificate fingerprint of the wrong shape', () => {
    const statement = (fingerprint: string) => [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: 'x.y', sha256_cert_fingerprints: [fingerprint] },
      },
    ]
    const valid = Array.from({ length: 32 }, () => 'AB').join(':')

    expect(() => parseAssetLinks(statement(valid))).not.toThrow()
    expect(() => parseAssetLinks(statement(valid.toLowerCase()))).toThrow()
    expect(() => parseAssetLinks(statement(valid.replaceAll(':', '')))).toThrow()
  })
})
