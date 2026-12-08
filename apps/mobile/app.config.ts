import { readFileSync } from 'node:fs'

import type { ConfigContext, ExpoConfig } from 'expo/config'

/** The version of a build: the release tag without its "v" (APP_VERSION, set by the release workflow), else the package's. */
export function buildVersion(env: Record<string, string | undefined>, packageVersion: string): string {
  const tag = env.APP_VERSION?.trim().replace(/^v/, '')
  return tag ? tag : packageVersion
}

/** Everything else is in app.json; only the version depends on the build, so Settings and the APK say which build runs. */
export default ({ config }: ConfigContext): ExpoConfig => {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
    version: string
  }
  return {
    ...config,
    name: config.name ?? 'Angler Pocket',
    slug: config.slug ?? 'angler-pocket',
    version: buildVersion(process.env, version),
  }
}
