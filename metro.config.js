// METRO SOZLAMASI (Expo standarti + bitta tuzatish).
//
// pdf-lib (PDF ni bo'laklash uchun) eski tslib@1 ni ishlatadi. Metro `import` uchun tslib ning
// "modules/index.js" o'ramini tanlaydi va u yerda `default` eksport yo'q — ilova ochilishda yiqiladi
// ("Cannot destructure property '__extends' of 'tslib.default'"). Shuning uchun tslib ni uning
// toza ES modul fayliga (tslib.es6.js) yo'naltiramiz. Boshqa paketlarga ta'sir qilmaydi.

const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// expo-sqlite veb versiyasi .wasm faylini import qiladi — Metro uni asset sifatida tanishi kerak.
if (!config.resolver.assetExts.includes('wasm')) config.resolver.assetExts.push('wasm');

const TSLIB_ESM = path.join(path.dirname(require.resolve('tslib')), 'tslib.es6.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'tslib') return { filePath: TSLIB_ESM, type: 'sourceFile' };
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
