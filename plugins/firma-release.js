// Firma el APK de release con una clave propia, que llega por variables de
// entorno (en GitHub Actions salen de los secretos del repo). Así cada APK
// nuevo se instala encima del anterior. Sin esas variables, firma con la
// clave de debug, como antes. La clave nunca se guarda en el repo.
const { withAppBuildGradle } = require('expo/config-plugins');

const CONFIG = `
        release {
            if (System.getenv('KIT_KEYSTORE_PATH')) {
                storeFile file(System.getenv('KIT_KEYSTORE_PATH'))
                storePassword System.getenv('KIT_KEYSTORE_PASSWORD')
                keyAlias System.getenv('KIT_KEY_ALIAS')
                keyPassword System.getenv('KIT_KEY_PASSWORD')
            }
        }`;

module.exports = function firmaRelease(config) {
  return withAppBuildGradle(config, (c) => {
    let g = c.modResults.contents;
    if (g.includes("System.getenv('KIT_KEYSTORE_PATH')")) return c;
    const debugFirma = /(signingConfigs\s*\{\s*debug\s*\{[^}]*\})/;
    const usoRelease = /(release\s*\{[^{}]*?)signingConfig signingConfigs\.debug/;
    if (!debugFirma.test(g) || !usoRelease.test(g)) throw new Error('firma-release: no se encontró la firma en android/app/build.gradle');
    g = g.replace(debugFirma, `$1${CONFIG}`);
    g = g.replace(usoRelease, "$1signingConfig System.getenv('KIT_KEYSTORE_PATH') ? signingConfigs.release : signingConfigs.debug");
    c.modResults.contents = g;
    return c;
  });
};
