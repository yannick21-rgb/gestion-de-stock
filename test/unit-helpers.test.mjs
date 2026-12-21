// Fichiers de test — helpers.js
// Test des fonctions pures du service d'accès aux données.

const {
  validateProduct,
  validateMovement,
  formatDate,
  formatCurrency,
  textScales,
} = await import('../src/utils/helpers.js');

const { describe, it } = await import('node:test');
const assert = await import('node:assert/strict');

describe('validateProduct', () => {
  it('accepte un produit complet avec nom, marque, prix et seuil', () => {
    const p = {
      nom: 'Pavilion 15',
      marque: 'HP',
      prixAchat: 80000,
      prixVente: 110000,
      stockMin: 2,
    };
    const errs = validateProduct(p);
    assert.deepEqual(errs, {});
  });

  it('rejette un produit sans nom', () => {
    const p = { marque: 'HP', prixAchat: 80000, prixVente: 110000 };
    const errs = validateProduct(p);
    assert.ok(errs.nom);
  });

  it('rejette un produit sans marque', () => {
    const p = { nom: 'Pavilion 15', prixAchat: 80000, prixVente: 110000 };
    const errs = validateProduct(p);
    assert.ok(errs.marque);
  });

  it('rejette un produit avec prixAchat négatif', () => {
    const p = { nom: 'Pavilion 15', marque: 'HP', prixAchat: -1000, prixVente: 110000 };
    const errs = validateProduct(p);
    assert.ok(errs.prixAchat);
  });

  it('accepte un produit avec prixAchat à 0 (produit offert)', () => {
    const p = { nom: 'Cadeau', marque: 'HP', prixAchat: 0, prixVente: 0 };
    const errs = validateProduct(p);
    assert.deepEqual(errs, {});
  });

  it('accepte un produit avec stockMin à 0', () => {
    const p = { nom: 'Stock nul', marque: 'HP', prixAchat: 100, prixVente: 200, stockMin: 0 };
    const errs = validateProduct(p);
    assert.deepEqual(errs, {});
  });

  it('rejette un produit avec stockMin négatif', () => {
    const p = { nom: 'Stock négatif', marque: 'HP', prixAchat: 100, prixVente: 200, stockMin: -5 };
    const errs = validateProduct(p);
    assert.ok(errs.stockMin);
  });
});

describe('validateMovement', () => {
  it('accepte un mouvement d entrée valide', () => {
    const m = { type: 'entree', quantite: 3, prixUnitaire: 80000 };
    const errs = validateMovement(m, 10);
    assert.deepEqual(errs, {});
  });

  it('accepte un mouvement de sortie valide', () => {
    const m = { type: 'sortie', quantite: 2, prixUnitaire: 110000 };
    const errs = validateMovement(m, 10);
    assert.deepEqual(errs, {});
  });

  it('rejette un mouvement avec quantité nulle', () => {
    const m = { type: 'entree', quantite: 0 };
    const errs = validateMovement(m, 10);
    assert.ok(errs.quantite);
  });

  it('rejette un mouvement avec quantité négative', () => {
    const m = { type: 'entree', quantite: -1 };
    const errs = validateMovement(m, 10);
    assert.ok(errs.quantite);
  });

  it('rejette un mouvement de sortie avec stock insuffisant', () => {
    const m = { type: 'sortie', quantite: 5 };
    const errs = validateMovement(m, 3);
    assert.ok(errs.quantite);
  });

  it('rejette un mouvement d ajustement avec quantité nulle', () => {
    const m = { type: 'ajustement', quantite: 0 };
    const errs = validateMovement(m, 10);
    assert.equal(errs.quantite, 'La quantité doit être supérieure à 0');
  });

  it('accepte un mouvement d ajustement avec quantité > 0', () => {
    const m = { type: 'ajustement', quantite: 1 };
    const errs = validateMovement(m, 10);
    assert.deepEqual(errs, {});
  });
});

describe('formatDate', () => {
  it('formate une date en format FR (jj/mm/aaaa)', () => {
    const d = new Date('2026-10-05T14:30:00');
    const s = formatDate(d.toISOString());
    assert.equal(s, '05/10/2026 14:30');
  });

  it('formate une date ISO', () => {
    const d = new Date('2026-10-05T14:30:00');
    const s = formatDate(d.toISOString(), 'ISO');
    assert.equal(s, '2026-10-05');
  });

  it('retourne une chaîne vide pour une date invalide', () => {
    assert.equal(formatDate('not-a-date'), '');
  });
});

describe('formatCurrency', () => {
  it('formate un montant en FCFA', () => {
    assert.equal(formatCurrency(12345), '12 345 FCFA');
  });

  it('formate un montant en EUR', () => {
    assert.equal(formatCurrency(123.45, 'EUR'), '123 EUR');
  });

  it('formate un montant en USD', () => {
    assert.equal(formatCurrency(123.45, '$'), '123.45 $');
  });

  it('retourne 0 avec la devise par défaut quand le montant est NaN', () => {
    assert.equal(formatCurrency('abc'), '0 FCFA');
  });
});

describe('textScales', () => {
  it('exporte les échelles de taille de texte', () => {
    assert.equal(textScales.petit, 0.9);
    assert.equal(textScales.normal, 1);
    assert.equal(textScales.grand, 1.15);
  });
});
