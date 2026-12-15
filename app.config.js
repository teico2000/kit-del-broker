// Toma app.json y le suma el número de versión del APK. En GitHub Actions,
// KIT_VERSION_CODE es el número de corrida: sube solo en cada build, que es
// lo que Android necesita para instalar una versión encima de la otra.
module.exports = ({ config }) => {
  const codigo = Number(process.env.KIT_VERSION_CODE) || 1;
  const version = process.env.KIT_VERSION_CODE ? `${config.version.split('.').slice(0, 2).join('.')}.${codigo}` : config.version;
  return { ...config, version, android: { ...config.android, versionCode: codigo } };
};
