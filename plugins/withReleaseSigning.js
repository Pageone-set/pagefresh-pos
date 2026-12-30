const { withAppBuildGradle } = require('@expo/config-plugins');

const RELEASE_SIGNING_BLOCK = `
        release {
            def storeFilePath = System.getenv("PAGEFRESH_STORE_FILE") ?: findProperty("PAGEFRESH_STORE_FILE")
            def storePasswordVal = System.getenv("PAGEFRESH_STORE_PASSWORD") ?: findProperty("PAGEFRESH_STORE_PASSWORD")
            def keyAliasVal = System.getenv("PAGEFRESH_KEY_ALIAS") ?: findProperty("PAGEFRESH_KEY_ALIAS")
            def keyPasswordVal = System.getenv("PAGEFRESH_KEY_PASSWORD") ?: findProperty("PAGEFRESH_KEY_PASSWORD")
            if (storeFilePath && storePasswordVal && keyAliasVal && keyPasswordVal) {
                storeFile file(storeFilePath)
                storeType "PKCS12"
                storePassword storePasswordVal
                keyAlias keyAliasVal
                keyPassword keyPasswordVal
            }
        }`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (!contents.includes('PAGEFRESH_STORE_FILE')) {
      contents = contents.replace(
        /(signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\})/,
        `$1\n${RELEASE_SIGNING_BLOCK}`
      );
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        `$1def hasReleaseSigning = (System.getenv("PAGEFRESH_STORE_FILE") ?: findProperty("PAGEFRESH_STORE_FILE")) != null\n            signingConfig hasReleaseSigning ? signingConfigs.release : signingConfigs.debug`
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });
};
