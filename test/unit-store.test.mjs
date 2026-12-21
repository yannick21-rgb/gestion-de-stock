// Fichiers de test — store.js (couches async, AsyncStorage mocké)
// Test des fonctions async du service de gestion de stock.
// L'AsyncStorage est remplacé par un objet mémoire (in-memory store) pour que
// les tests ne nécessitent pas un vrai dispositif React Native.

const { describe, it } = await import('node:test');
const assert = await import('node:assert/strict');

// ═══════════════════════════════════════════════════════════════════════════
// Mocks
// ═══════════════════════════════════════════════════════════════════════════

const mockReactNative = {
  Platform: { OS: 'ios', select: () => ({ ios: true, android: false }) },
  StatusBar: { style: () => ({ backgroundColor: '#000' }) },
  Dimensions: { get: () => ({ window: { width: 375, height: 812 } }) },
  AppRegistry: { registerComponent: () => {}, obtainComponent: () => ({}), runApplication: () => {} },
  ColorPropType: null,
  Text: 'Text',
  View: 'View',
  ScrollView: 'ScrollView',
  TextInput: 'TextInput',
  FlatList: 'FlatList',
  Image: 'Image',
  ImageBackground: 'ImageBackground',
  TouchableOpacity: 'TouchableOpacity',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  SafeAreaView: 'SafeAreaView',
};

const store = new Map();

const mockAsyncStorage = {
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

// ═══════════════════════════════════════════════════════════════════════════
// Données d'exemple
// ═══════════════════════════════════════════════════════════════════════════

const sampleProducts = [
  { id: 'p1', nom: 'Pavillon 15', marque: 'HP', ref: 'P100', prixAchat: 80000, prixVente: 110000, stockMin: 2, stock: 7 },
  { id: 'p2', nom: 'Echo Dot', marque: 'Amazon', ref: 'E200', prixAchat: 4000, prixVente: 7000, stockMin: 5, stock: 3 },
  { id: 'p3', nom: 'Clavier', marque: 'Logitech', ref: 'C300', prixAchat: 2500, prixVente: 5000, stockMin: 1, stock: 0 },
];

const sampleMovements = [
  { id: 'm1', produitId: 'p1', type: 'entree', quantite: 10, prixUnitaire: 80000, prixTotal: 800000, date: '2026-11-10T09:00:00', note: 'Réception' },
  { id: 'm2', produitId: 'p1', type: 'sortie', quantite: 3, prixUnitaire: 110000, prixTotal: 330000, date: '2026-11-11T10:00:00', note: 'Vente' },
  { id: 'm3', produitId: 'p2', type: 'entree', quantite: 5, prixUnitaire: 4000, prixTotal: 20000, date: '2026-11-10T14:00:00', note: 'Réception' },
];

// ═══════════════════════════════════════════════════════════════════════════
// Configuration du mock avant les tests
// ═══════════════════════════════════════════════════════════════════════════

// Injection du mock dans globalThis AVANT d'importer store.js
globalThis.__AsyncStorage__ = mockAsyncStorage;

// Préparation des données d'exemple pour les tests
mockAsyncStorage.setItem('@products', JSON.stringify(sampleProducts));
mockAsyncStorage.setItem('@movements', JSON.stringify(sampleMovements));
mockAsyncStorage.setItem('@orders', JSON.stringify([]));

// ═══════════════════════════════════════════════════════════════════════════
// Tests
// ═══════════════════════════════════════════════════════════════════════════

describe('store.js (AsyncStorage mocké)', () => {
  let storeMod;

  // Charge le module avant chaque test
  const load = async () => {
    storeMod = await import('../src/services/store-local.js');
    // Reset du store
    await storeMod.resetData();
    // Recharger les données d'exemple
    await mockAsyncStorage.clear();
    mockAsyncStorage.setItem('@products', JSON.stringify(sampleProducts));
    mockAsyncStorage.setItem('@movements', JSON.stringify(sampleMovements));
    mockAsyncStorage.setItem('@orders', JSON.stringify([]));
    await storeMod.getProducts();
    await storeMod.getMovements();
    return storeMod;
  };

  // ── Test de base ────────────────────────────────────────────────────────

  it('charge le module store.js', async () => {
    const mod = await load();
    assert.ok(mod.addProduct);
    assert.ok(mod.addMovement);
    assert.ok(mod.getProducts);
    assert.ok(mod.getMovements);
  });

  // ── Tests fonctionnels ─────────────────────────────────────────────────

  it('ajoute un produit', async () => {
    const mod = await load();
    const p = await mod.addProduct({ nom: 'Nouveau', marque: 'Test', ref: 'N1', prixAchat: 100, prixVente: 150 });
    assert.ok(p.id);
    assert.equal(p.nom, 'Nouveau');
    assert.deepEqual(await mod.getProducts(), [...sampleProducts, p]);
  });

  it('ajoute un mouvement de stock', async () => {
    const mod = await load();
    const p = await mod.addProduct({ nom: 'TestProd', marque: 'Test', ref: 'T1', prixAchat: 100, prixVente: 200 });
    const m = await mod.addMovement({ produitId: p.id, type: 'entree', quantite: 5 });
    assert.equal(m.movement.type, 'entree');
    assert.ok(m.movement.id);
    assert.ok(m.movement.date);
  });

  it('supprime un produit inexistant', async () => {
    const mod = await load();
    const res = await mod.deleteProduct('inconnu');
    assert.equal(res.success, false);
  });

  it('ne supprime pas un produit qui a des mouvements', async () => {
    const mod = await load();
    const res = await mod.deleteProduct(sampleProducts[0].id);
    assert.equal(res.success, false);
  });

  it('retourne les produits', async () => {
    const mod = await load();
    const prods = await mod.getProducts();
    assert.equal(prods.length, sampleProducts.length);
  });

  it('retourne les mouvements', async () => {
    const mod = await load();
    const ms = await mod.getMovements();
    assert.equal(ms.length, sampleMovements.length);
  });

  it('renvoie les derniers mouvements avec le produit associé', async () => {
    const mod = await load();
    const recent = await mod.getRecentMovements(2);
    assert.equal(recent.length, 2);
    assert.equal(recent[0].product.id, 'p1');
    assert.equal(recent[0].type, 'sortie');
  });

  it('retourne les alertes', async () => {
    const mod = await load();
    const alerts = await mod.getAlertProducts();
    assert.ok(Array.isArray(alerts));
    // p3 stock 0 <= stockMin 1 → en alerte
  });

  it('fonctionne après resetData', async () => {
    const mod = await load();
    await mod.resetData();
    const prods = await mod.getProducts();
    assert.deepEqual(prods, []);
    const ms = await mod.getMovements();
    assert.deepEqual(ms, []);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// Chargement du module store.js
// ═══════════════════════════════════════════════════════════════════════════

const loadStoreModule = async () => {
  const mod = await import('../src/services/store-local.js');
  return mod;
};
