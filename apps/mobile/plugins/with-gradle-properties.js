const { withGradleProperties } = require('expo/config-plugins')

// Writes the given key/value pairs into the generated android/gradle.properties. Set the values in app.json.
module.exports = function withGradleProps(config, properties = {}) {
  return withGradleProperties(config, (modConfig) => {
    const keys = new Set(Object.keys(properties))
    modConfig.modResults = modConfig.modResults.filter((item) => item.type !== 'property' || !keys.has(item.key))
    for (const [key, value] of Object.entries(properties)) {
      modConfig.modResults.push({ type: 'property', key, value })
    }
    return modConfig
  })
}
