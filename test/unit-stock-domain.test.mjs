// Tests du domaine stock (fonctions pures, sans mock de stockage).
// Objectif : verrouiller les règles métier avant toute migration d'architecture.

const { describe, it } = await import('node:test');
const assert = await import('node:assert/strict');

const {
  stockDelta,
  getStockForProduct,
  getStockForAllProducts,
  getAlertProducts,
  getDashboardStats,
  getRecap,
} = await import('../src/domain/stock.js');

describe('stockDelta', () => {
  it('ajoute pour une entrée', () => {
    assert.equal(stockDelta({ type: 'entree', quantite: 3 }), 3);
  });

  it('soustrait pour une sortie', () => {
    assert.equal(stockDelta({ type: 'sortie', quantite: 2 }), -2);
  });

  it('applique un ajustement', () => {
    assert.equal(stockDelta({ type: 'ajustement', quantite: 4 }), 4);
  });

  it('ignore une quantité manquante', () => {
    assert.equal(stockDelta({ type: 'entree' }), 0);
    assert.equal(stockDelta(null), 0);
  });

  it('ignore un type inconnu', () => {
    assert.equal(stockDelta({ type: 'transfert', quantite: 10 }), 0);
  });

  it('normalise une quantité négative', () => {
    assert.equal(stockDelta({ type: 'sortie', quantite: -5 }), -5);
    assert.equal(stockDelta({ type: 'entree', quantite: -5 }), 5);
  });
});

describe('getStockForProduct', () => {
  const movements = [
    { produitId: 'p1', type: 'entree', quantite: 5 },
    { produitId: 'p1', type: 'sortie', quantite: 2 },
    { produitId: 'p2', type: 'entree', quantite: 100 },
  ];

  it('additionne les mouvements du produit', () => {
    assert.equal(getStockForProduct('p1', movements), 3);
  });

  it('retourne 0 pour un produit inconnu', () => {
    assert.equal(getStockForProduct('inconnu', movements), 0);
  });

  it('ignore les autres produits', () => {
    assert.equal(getStockForProduct('p2', movements), 100);
  });
});

describe('getStockForAllProducts', () => {
  const products = [
    { id: 'p1', nom: 'Pavilion', prixAchat: 1000, prixVente: 1500, stockMin: 2 },
    { id: 'p2', nom: 'Echo', prix: 4000 },
  ];

  it('ajoute le stock et complète les champs manquants', () => {
    const result = getStockForAllProducts(products, [
      { produitId: 'p1', type: 'entree', quantite: 5 },
      { produitId: 'p1', type: 'sortie', quantite: 2 },
      { produitId: 'p2', type: 'ajustement', quantite: 3 },
    ]);

    assert.equal(result[0].stock, 3);
    assert.equal(result[1].stock, 3);
    assert.equal(result[0].prixAchat, 1000);
    assert.equal(result[0].prixVente, 1500);
    assert.equal(result[0].marque, '');
    assert.equal(result[0].caracteristiques, '');
    assert.equal(result[0].stockMin, 2);
    assert.equal(result[1].stockMin, 1);
    assert.equal(result[1].prixAchat, 4000);
    assert.equal(result[1].prixVente, 4000);
  });

  it('donne 0 aux produits sans mouvement', () => {
    const result = getStockForAllProducts([{ id: 'p1' }], []);
    assert.equal(result[0].stock, 0);
  });
});

describe('getAlertProducts', () => {
  const products = [
    { id: 'p1', stock: 2, stockMin: 3 },
    { id: 'p2', stock: 5, stockMin: 5 },
    { id: 'p3', stock: 6, stockMin: 5 },
  ];

  it('retourne les produits à ou sous le seuil', () => {
    assert.deepEqual(getAlertProducts(products).map((p) => p.id), ['p1', 'p2']);
  });

  it('retourne un tableau vide pour un tableau vide', () => {
    assert.deepEqual(getAlertProducts([]), []);
  });
});

describe('getDashboardStats', () => {
  it('additionne les entrées/sorties et le stock produit', () => {
    const stats = getDashboardStats(
      [
        { id: 'p1', stock: 4 },
        { id: 'p2', stock: 7 },
      ],
      [
        { type: 'entree', quantite: 10 },
        { type: 'sortie', quantite: 3 },
        { type: 'ajustement', quantite: 100 },
      ]
    );

    assert.equal(stats.stockTotal, 10);
    assert.equal(stats.totalVendu, 3);
    assert.equal(stats.stockRestant, 11);
    assert.equal(stats.nbProduits, 2);
  });
});

describe('getRecap', () => {
  const now = new Date();
  const at = (dayOffset, hour = 12) => {
    const d = new Date(now);
    d.setDate(now.getDate() + dayOffset);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  const products = [
    { id: 'p1', nom: 'Pavilion', prixAchat: 100, prixVente: 150, stockMin: 2 },
  ];

  it('prend les entrées/sorties de la période et exclut ajustements/types inconnus', () => {
    const recap = getRecap(
      products,
      [
        { produitId: 'p1', type: 'entree', quantite: 10, prixUnitaire: 100, prixTotal: 1000, date: at(0) },
        { produitId: 'p1', type: 'sortie', quantite: 3, prixUnitaire: 150, prixTotal: 450, date: at(0) },
        { produitId: 'p1', type: 'ajustement', quantite: 5, prixTotal: 0, date: at(0) },
        { produitId: 'p1', type: 'transfert', quantite: 2, prixTotal: 0, date: at(0) },
        { produitId: 'p1', type: 'entree', quantite: 99, prixTotal: 9900, date: at(-1) },
      ],
      'jour'
    );

    assert.equal(recap.qteAchetee, 10);
    assert.equal(recap.qteVendue, 3);
    assert.equal(recap.totalAchats, 1000);
    assert.equal(recap.totalVentes, 450);
    assert.equal(recap.totalBenefices, 150);
    assert.equal(recap.nbMouvements, 2);
    assert.equal(recap.details.length, 1);
    assert.equal(recap.details[0].qteAchetee, 10);
    assert.equal(recap.details[0].qteVendue, 3);
    assert.equal(recap.details[0].benefice, 150);
  });

  it('calcule le bénéfice sur le coût des seules unités vendues', () => {
    const recap = getRecap(
      [{ id: 'p1', nom: 'Pavilion', prixAchat: 1000, prixVente: 2000 }],
      [
        { produitId: 'p1', type: 'entree', quantite: 3, prixUnitaire: 1000, prixTotal: 3000, date: at(0) },
        { produitId: 'p1', type: 'sortie', quantite: 1, prixUnitaire: 2000, prixTotal: 2000, date: at(0) },
      ],
      'jour'
    );

    assert.equal(recap.totalAchats, 3000);
    assert.equal(recap.totalVentes, 2000);
    assert.equal(recap.totalBenefices, 1000);
    assert.equal(recap.details[0].benefice, 1000);
  });

  it('retourne des zéros pour une période sans mouvement', () => {
    const recap = getRecap(products, [], 'semaine');
    assert.equal(recap.qteAchetee, 0);
    assert.equal(recap.qteVendue, 0);
    assert.equal(recap.totalAchats, 0);
    assert.equal(recap.totalVentes, 0);
    assert.equal(recap.totalBenefices, 0);
    assert.equal(recap.nbMouvements, 0);
    assert.deepEqual(recap.details, []);
  });
});