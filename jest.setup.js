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
