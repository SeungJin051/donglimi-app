const { withGradleProperties } = require('expo/config-plugins')

/**
 * Prevents Gradle JVM heap/metaspace OOM during Android Release builds on EAS
 * (Expo SDK 58 + RN 0.88 + Reanimated 4 + AdMob exceeds default 2g/512m).
 */
module.exports = function withGradleMemory(config) {
  return withGradleProperties(config, (modConfig) => {
    const jvmArgs = '-Xmx4096m -XX:MaxMetaspaceSize=1024m'
    const existing = modConfig.modResults.find(
      (item) => item.type === 'property' && item.key === 'org.gradle.jvmargs'
    )
    if (existing) {
      existing.value = jvmArgs
    } else {
      modConfig.modResults.push({
        type: 'property',
        key: 'org.gradle.jvmargs',
        value: jvmArgs,
      })
    }
    return modConfig
  })
}
