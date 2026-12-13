import { readFileSync } from 'node:fs'

import type { ConfigContext, ExpoConfig } from 'expo/config'

/** The version of a build: the release tag without its "v" (APP_VERSION, set by the release workflow), else the package's. */
export function buildVersion(env: Record<string, string | undefined>, packageVersion: string): string {
  const tag = env.APP_VERSION?.trim().replace(/^v/, '')
  return tag ? tag : packageVersion
}

const VERSION_PART = 100

/**
 * The Android version code of a version: 0.2.1 is 201, 1.4.12 is 10412, so a newer release installs over an older one.
 * A pre-release has the code of its release. A version that is not x.y.z (with parts under 100) gets 1.
 */
export function androidVersionCode(version: string): number {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version)
  if (match === null) return 1
  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number]
  if (minor >= VERSION_PART || patch >= VERSION_PART) return 1
  return Math.max(1, (major * VERSION_PART + minor) * VERSION_PART + patch)
}

/** Everything else is in app.json; only the version (and its code) depends on the build, so Settings and the APK say which build runs. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string
  }
  const appVersion = buildVersion(process.env, version)
  return {
    ...config,
    name: config.name ?? 'Angler Pocket',
    slug: config.slug ?? 'angler-pocket',
    version: appVersion,
    android: { ...config.android, versionCode: androidVersionCode(appVersion) },
  }
}
