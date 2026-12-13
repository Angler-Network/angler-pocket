import { describe, expect, it } from 'vitest'

import { androidVersionCode, buildVersion } from './app.config'

describe('buildVersion', () => {
  it.each([
    ['a release tag', 'v0.1.0-rc6', '0.1.0-rc6'],
    ['a version without the v', '0.1.0', '0.1.0'],
    ['a tag with spaces', ' v1.2.3 ', '1.2.3'],
    ['nothing: a debug or local build', undefined, '0.1.0'],
    ['an empty value', '', '0.1.0'],
  ])('takes the version from %s', (_name, tag, expected) => {
    expect(buildVersion({ APP_VERSION: tag }, '0.1.0')).toBe(expected)
  })
})

describe('androidVersionCode', () => {
  it.each([
    ['0.2.1', 201],
    ['0.2.2', 202],
    ['0.10.0', 1000],
    ['1.4.12', 10412],
    ['0.2.1-share-check', 201],
    ['not-a-version', 1],
  ])('gives %s the code %i, so every release installs over the one before', (version, code) => {
    expect(androidVersionCode(version)).toBe(code)
  })
})
