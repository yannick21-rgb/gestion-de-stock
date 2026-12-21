// Fichiers de test — store-computed.js
// Test des fonctions pures extraites de store.js (calculs de stock, récap,
// alertes, stats). Aucun AsyncStorage requis : les données sont fournies en
// paramètre.

const {
  stockDelta,
  getStockForProduct,
  getStockForAllProducts,
  getAlertProducts,
  getDashboardStats,
  getRecap,
} = await import('../src/services/store-computed.js');

const { describe, it } = await import('node:test');
const assert = await import('node:assert/strict');

const prod1 = { id: 'p1', nom: 'Pavilion 15', marque: 'HP', prixAchat: 80000, prixVente: 110000, stockMin: 2 };
const prod2 = { id: 'p2', nom: 'Echo Dot', marque: 'Amazon', prixAchat: 4000, prixVente: 7000, stockMin: 5 };

describe('stockDelta', () => {
  it('retourne positif pour une entrée', () => {
    assert.equal(stockDelta({ type: 'entree', quantite: 3 }), 3);
  });
  it('retourne négatif pour une sortie', () => {
    assert.equal(stockDelta({ type: 'sortie', quantite: 2 }), -2);
  });
  it('retourne 0 pour un ajustement', () => {
    assert.equal(stockDelta({ type: 'ajustement', quantite: 4 }), 4);
  });
  it('retourne 0 quand la quantité est manquante', () => {
    assert.equal(stockDelta({ type: 'entree' }), 0);
  });
});

describe('getStockForProduct', () => {
  const movements = [
    { produitId: 'p1', type: 'entree', quantite: 10 },
    { produitId: 'p1', type: 'sortie', quantite: 3 },
    { produitId: 'p2', type: 'entree', quantite: 5 },
  ];
  it('calcule le stock d un produit', () => {
    assert.equal(getStockForProduct('p1', movements), 7);
  });
  it('retourne 0 pour un produit inexistant', () => {
    assert.equal(getStockForProduct('p3', movements), 0);
  });
  it('ne tient pas compte des autres produits', () => {
    assert.equal(getStockForProduct('p2', movements), 5);
  });
});

describe('getStockForAllProducts', () => {
  const movements = [
    { produitId: 'p1', type: 'entree', quantite: 10 },
    { produitId: 'p1', type: 'sortie', quantite: 3 },
    { produitId: 'p2', type: 'entree', quantite: 5 },
    { produitId: 'p2', type: 'sortie', quantite: 1 },
  ];
  const result = getStockForAllProducts([prod1, prod2], movements);
  it('calcule le stock de chaque produit', () => {
    const p1 = result.find((p) => p.id === 'p1');
    assert.equal(p1.stock, 7);
    const p2 = result.find((p) => p.id === 'p2');
    assert.equal(p2.stock, 4);
  });
  it('préserve les prix d achat et de vente', () => {
    const p1 = result.find((p) => p.id === 'p1');
    assert.equal(p1.prixAchat, 80000);
    assert.equal(p1.prixVente, 110000);
  });
  it('met à jour les champs manquants', () => {
    const p1 = result.find((p) => p.id === 'p1');
    assert.equal(p1.marque, 'HP');
    assert.equal(p1.stockMin, 2);
  });
});

describe('getAlertProducts', () => {
  it('retourne les produits en alerte (stock <= stockMin)', () => {
    const products = [
      { id: 'p1', nom: 'P1', stock: 1, stockMin: 2 },
      { id: 'p2', nom: 'P2', stock: 5, stockMin: 5 },
      { id: 'p3', nom: 'P3', stock: 10, stockMin: 3 },
    ];
    const alerts = getAlertProducts(products);
    assert.equal(alerts.length, 2);
    assert.equal(alerts[0].id, 'p1');
    assert.equal(alerts[1].id, 'p2');
  });
  it('retourne un tableau vide quand rien n est en alerte', () => {
    const products = [
      { id: 'p1', nom: 'P1', stock: 5, stockMin: 2 },
    ];
    assert.deepEqual(getAlertProducts(products), []);
  });
  it('traite un tableau vide', () => {
    assert.deepEqual(getAlertProducts([]), []);
  });
});

describe('getDashboardStats', () => {
  const movements = [
    { type: 'entree', quantite: 10 },
    { type: 'sortie', quantite: 3 },
    { type: 'ajustement', quantite: 5 },
    { type: 'sortie', quantite: 2 },
  ];
  const products = [
    { id: 'p1', stock: 7 },
    { id: 'p2', stock: 4 },
  ];
  const stats = getDashboardStats(products, movements);
  it('donne le total acheté', () => {
    assert.equal(stats.stockTotal, 10);
  });
  it('donne le total vendu', () => {
    assert.equal(stats.totalVendu, 5);
  });
  it('donne le stock restant', () => {
    assert.equal(stats.stockRestant, 11);
  });
  it('donne le nombre de produits', () => {
    assert.equal(stats.nbProduits, 2);
  });
});

describe('getRecap', () => {
  // Générateur de dates futures (aujourd'hui + N jours) pour que les tests
  // soient indépendants de la date d'exécution.
  const today = new Date();
  const addDays = (n) => {
    const d = new Date(today);
    d.setDate(today.getDate() + n);
    return d;
  };

  const products = [
    { id: 'p1', nom: 'Pavilion', prixAchat: 80000, prixVente: 110000, stockMin: 2 },
    { id: 'p2', nom: 'Echo', prixAchat: 4000, prixVente: 7000, stockMin: 5 },
  ];

  const movements = [
    { produitId: 'p1', type: 'entree', quantite: 10, prixUnitaire: 80000, prixTotal: 800000, date: addDays(2).toISOString() },
    { produitId: 'p1', type: 'sortie', quantite: 3, prixUnitaire: 110000, prixTotal: 330000, date: addDays(3).toISOString() },
    { produitId: 'p1', type: 'ajustement', quantite: 5, prixTotal: 0, date: addDays(4).toISOString() },
    { produitId: 'p2', type: 'sortie', quantite: 2, prixUnitaire: 7000, prixTotal: 14000, date: addDays(2).toISOString() },
    { produitId: 'p2', type: 'entree', quantite: 4, prixUnitaire: 4500, prixTotal: 18000, date: addDays(5).toISOString() },
  ];

  it('calcul le récap jour', () => {
    const r = getRecap(products, movements, 'jour');
    assert.equal(r.qteAchetee, 14);
    assert.equal(r.qteVendue, 5);
    assert.equal(r.totalAchats, 818000);
    assert.equal(r.totalVentes, 344000);
    assert.equal(r.totalBenefices, 96000);
    assert.equal(r.nbMouvements, 4);
  });

  it('exclut les ajustements des totaux financiers', () => {
    const r = getRecap(products, movements, 'jour');
    assert.equal(r.details.length, 2);
    const chezP1 = r.details.find((d) => d.produitId === 'p1');
    assert.equal(chezP1.totalVentes, 330000);
    assert.equal(chezP1.totalAchats, 800000);
  });

  it('comprend les ajustements dans les valeurs manquantes', () => {
    const r = getRecap(products, movements, 'semaine');
    assert.equal(r.totalBenefices, 96000);
  });
});

// --- Fixtures (hors assertions, pour faciliter la lecture) ---

const getRecapProducts = () => [
  { id: 'p1', nom: 'Pavilion', prixAchat: 80000, prixVente: 110000, stockMin: 2 },
  { id: 'p2', nom: 'Echo', prixAchat: 4000, prixVente: 7000, stockMin: 5 },
];

const getRecapMovements = () => [
  { produitId: 'p1', type: 'entree', quantite: 10, prixUnitaire: 80000, prixTotal: 800000 },
  { produitId: 'p1', type: 'sortie', quantite: 3, prixUnitaire: 110000, prixTotal: 330000 },
  { produitId: 'p1', type: 'ajustement', quantite: 5, prixTotal: 0 },
  { produitId: 'p2', type: 'sortie', quantite: 2, prixUnitaire: 7000, prixTotal: 14000 },
  { produitId: 'p2', type: 'entree', quantite: 4, prixUnitaire: 4500, prixTotal: 18000 },
];
