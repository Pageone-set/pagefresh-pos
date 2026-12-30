const { withAppBuildGradle, withGradleProperties, withProjectBuildGradle } = require('@expo/config-plugins');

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
  config = withGradleProperties(config, (cfg) => {
    const props = cfg.modResults;
    const existing = props.find((p) => p.type === 'property' && p.key === 'android.kotlinVersion');
    if (existing) {
      existing.value = '1.9.25';
    } else {
      props.push({ type: 'property', key: 'android.kotlinVersion', value: '1.9.25' });
    }
    return cfg;
  });

  config = withProjectBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (contents.includes("kotlinVersion = findProperty('android.kotlinVersion')")) {
      contents = contents.replace(
        /kotlinVersion\s*=\s*findProperty\('android\.kotlinVersion'\)\s*\?:\s*'[^']*'/,
        "kotlinVersion = findProperty('android.kotlinVersion') ?: '1.9.25'"
      );
    } else if (!contents.includes('kotlinVersion = "1.9.25"')) {
      contents = contents.replace(
        /(ext\s*\{)/,
        '$1\n        kotlinVersion = findProperty(\'android.kotlinVersion\') ?: \'1.9.25\''
      );
    }
    // Also ensure kotlin-gradle-plugin uses 1.9.25
    contents = contents.replace(
      /org\.jetbrains\.kotlin:kotlin-gradle-plugin(:\$?\{?kotlinVersion\}?|:[^'")\s]*)?/g,
      "org.jetbrains.kotlin:kotlin-gradle-plugin:1.9.25"
    );
    cfg.modResults.contents = contents;
    return cfg;
  });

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
