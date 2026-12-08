const { withAppBuildGradle } = require('expo/config-plugins')

const MARKER = '// angler-release-signing'

// The keystore settings are read from the environment of the Gradle process, so that no key or password is in the repo
// or in the generated android/ folder. Without ANGLER_KEYSTORE_FILE the release build keeps the debug key, so a judge
// can build the APK from a fresh clone; scripts/build-release-apk.sh refuses to run without the settings.
const SIGNING_CONFIG = `        release {
            ${MARKER}
            def keystoreFile = System.getenv('ANGLER_KEYSTORE_FILE')
            if (keystoreFile) {
                storeFile file(keystoreFile)
                storePassword System.getenv('ANGLER_KEYSTORE_PASSWORD')
                keyAlias System.getenv('ANGLER_KEY_ALIAS')
                keyPassword System.getenv('ANGLER_KEY_PASSWORD')
            }
        }
`

const RELEASE_SIGNING =
  "signingConfig System.getenv('ANGLER_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug"

function applyReleaseSigning(contents) {
  if (contents.includes(MARKER)) return contents

  const signingBlock = /signingConfigs\s*\{[\s\S]*?\n {4}\}/
  const releaseBlock = /(release\s*\{[^}]*?)\n(\s*)\/\/ Caution![\s\S]*?\n\s*signingConfig signingConfigs\.debug/
  if (!signingBlock.test(contents) || !releaseBlock.test(contents)) {
    throw new Error(
      'with-release-signing: app/build.gradle does not have the expected signingConfigs and release blocks',
    )
  }

  return contents
    .replace(signingBlock, (block) => block.replace(/\n {4}\}$/, `\n${SIGNING_CONFIG}    }`))
    .replace(releaseBlock, (_match, head, indent) => `${head}\n${indent}${RELEASE_SIGNING}`)
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (modConfig) => {
    if (modConfig.modResults.language !== 'groovy') {
      throw new Error('with-release-signing supports a Groovy app/build.gradle only')
    }
    modConfig.modResults.contents = applyReleaseSigning(modConfig.modResults.contents)
    return modConfig
  })
}

module.exports.applyReleaseSigning = applyReleaseSigning
