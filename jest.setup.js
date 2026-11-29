// TESTLAR UCHUN SOZLAMA — telefonning o'zida bo'lgan narsalarni (xotira, maxfiy ombor)
// test muhitida soxta (mock) versiyalar bilan almashtiramiz.

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Maxfiy ombor — oddiy xotiradagi lug'at
jest.mock('expo-secure-store', () => {
  const store = new Map();
  return {
    getItemAsync: jest.fn(async (k) => store.get(k) ?? null),
    setItemAsync: jest.fn(async (k, v) => void store.set(k, v)),
    deleteItemAsync: jest.fn(async (k) => void store.delete(k)),
  };
});

// SQLite test muhitida yo'q — ilova avtomatik AsyncStorage'ga o'tadi (migratsiya mantig'i alohida testlanadi)
jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => {
    throw new Error('SQLite testda mavjud emas');
  }),
}));

// Tasodifiy baytlar — Node crypto orqali
jest.mock('expo-crypto', () => ({
  getRandomBytes: (n) => new Uint8Array(require('crypto').randomBytes(n)),
  getRandomBytesAsync: async (n) => new Uint8Array(require('crypto').randomBytes(n)),
  digestStringAsync: async (_alg, data) => require('crypto').createHash('sha256').update(data).digest('hex'),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));
