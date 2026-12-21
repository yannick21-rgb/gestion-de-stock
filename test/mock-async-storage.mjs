// Mock AsyncStorage pour les tests unitaires.
// Implémente l'API minimale utilisée par store.js.

const store = new Map();

export const mockAsyncStorage = {
  _getData() {
    return Object.fromEntries(store);
  },
  _setData(data) {
    for (const [k, v] of Object.entries(data)) {
      store.set(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
  },
  async setItem(key, value) {
    store.set(key, typeof value === 'string' ? value : JSON.stringify(value));
  },
  async getItem(key) {
    const v = store.get(key);
    return v === undefined ? null : v;
  },
  async removeItem(key) {
    store.delete(key);
  },
  async clear() {
    store.clear();
  },
  async multiSet(pairs) {
    for (const [k, v] of pairs) {
      await this.setItem(k, v);
    }
  },
  async multiGet(keys) {
    const result = await Promise.all(keys.map((k) => this.getItem(k)));
    return result;
  },
};
