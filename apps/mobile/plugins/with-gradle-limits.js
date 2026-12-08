const { withGradleProperties } = require('expo/config-plugins')

// Caps Gradle and Kotlin memory so a build fits on a small machine.
const LIMITS = {
  'org.gradle.jvmargs': '-Xmx2g -XX:MaxMetaspaceSize=512m',
  'kotlin.daemon.jvmargs': '-Xmx1g',
  'org.gradle.workers.max': '2',
}

module.exports = function withGradleLimits(config) {
  return withGradleProperties(config, (modConfig) => {
    const keys = new Set(Object.keys(LIMITS))
    modConfig.modResults = modConfig.modResults.filter((item) => item.type !== 'property' || !keys.has(item.key))
    for (const [key, value] of Object.entries(LIMITS)) {
      modConfig.modResults.push({ type: 'property', key, value })
    }
    return modConfig
  })
}
