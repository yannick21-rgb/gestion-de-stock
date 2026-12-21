/**
 * Domaine — règles pures de gestion de stock.
 *
 * Aucune dépendance à React Native, AsyncStorage ou au réseau : ces fonctions
 * peuvent être testées unitairement et réutilisées par le service et l'UI.
 *
 * Règles métier :
 * - entree / ajustement augmentent le stock ;
 * - sortie le diminue ;
 * - les quantités d'entrée et de sortie sont normalisées en valeur absolue ;
 * - un ajustement conserve son signe, car il représente un delta ;
 * - un type inconnu ne modifie pas le stock.
 */

export const stockDelta = (movement) => {
  if (movement?.type === 'ajustement') return Number(movement?.quantite) || 0;
  const quantity = Math.abs(Number(movement?.quantite) || 0);
  if (movement?.type === 'sortie') return -quantity;
  if (movement?.type === 'entree') return quantity;
  return 0;
};

/**
 * Stock d'un produit à partir de ses mouvements.
 * @param {string} productId
 * @param {Array} movements
 * @returns {number}
 */
export const getStockForProduct = (productId, movements) => {
  let stock = 0;
  for (const movement of movements || []) {
    if (movement?.produitId === productId) {
      stock += stockDelta(movement);
    }
  }
  return stock;
};

/**
 * Stock global pour tous les produits, à partir des mouvements.
 * Les produits sans mouvement reçoivent un stock de 0.
 */
export const getStockForAllProducts = (products, movements) => {
  const stockMap = {};
  for (const movement of movements || []) {
    const productId = movement?.produitId;
    if (!productId) continue;
    if (!(productId in stockMap)) stockMap[productId] = 0;
    stockMap[productId] += stockDelta(movement);
  }

  return (products || []).map((product) => ({
    ...product,
    id: String(product?.id ?? ''),
    nom: typeof product?.nom === 'string' && product.nom.trim() ? product.nom : 'Produit sans nom',
    reference: String(product?.reference ?? ''),
    prixAchat: product?.prixAchat ?? product?.prix ?? 0,
    prixVente: product?.prixVente ?? product?.prix ?? 0,
    marque: typeof product?.marque === 'string' ? product.marque : '',
    caracteristiques: typeof product?.caracteristiques === 'string' ? product.caracteristiques : '',
    categorie: typeof product?.categorie === 'string' ? product.categorie : 'PC',
    stockMin: Number(product?.stockMin ?? 1),
    stock: stockMap[product?.id] ?? 0,
  }));
};

/**
 * Produits en alerte : stock <= seuil minimum.
 */
export const getAlertProducts = (products) => {
  return (products || []).filter(
    (product) => Number(product?.stock ?? 0) <= Number(product?.stockMin ?? 0)
  );
};

/**
 * Statistiques du tableau de bord.
 * NB : `stockTotal` est le total des entrées (achats), pas le stock physique ;
 * le stock physique est dans `stockRestant`. Le nom est conservé pour la
 * compatibilité avec l'UI existante.
 */
export const getDashboardStats = (products, movements) => {
  let totalAchete = 0;
  let totalVendu = 0;

  for (const movement of movements || []) {
    const quantity = Number(movement?.quantite) || 0;
    if (movement?.type === 'entree') totalAchete += quantity;
    else if (movement?.type === 'sortie') totalVendu += quantity;
  }

  const stockRestant = (products || []).reduce(
    (acc, product) => acc + Number(product?.stock ?? 0),
    0
  );

  return {
    stockTotal: totalAchete,
    totalVendu,
    stockRestant,
    nbProduits: (products || []).length,
  };
};

const startOfDay = (date) => {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
};

const isStockMovement = (movement) =>
  movement?.type === 'entree' || movement?.type === 'sortie';

/**
 * Récapitulatif d'une période (jour / semaine / mois).
 * Seuls les mouvements `entree` et `sortie` comptent : les ajustements et les
 * types inconnus sont exclus de la synthèse financière.
 */
export const getRecap = (products, movements, period) => {
  const now = new Date();
  let from;

  if (period === 'jour') {
    from = startOfDay(now);
  } else if (period === 'semaine') {
    from = new Date(now);
    from.setDate(now.getDate() - 6);
    from.setHours(0, 0, 0, 0);
  } else {
    from = new Date(now);
    from.setDate(now.getDate() - 29);
    from.setHours(0, 0, 0, 0);
  }

  const inRange = (movements || []).filter((movement) => {
    if (!movement || !isStockMovement(movement)) return false;
    const date = new Date(movement.date);
    if (Number.isNaN(date.getTime())) return false;
    return date >= from;
  });

  const productMap = {};
  for (const product of products || []) productMap[product?.id] = product;

  let qteAchetee = 0;
  let qteVendue = 0;
  let totalAchats = 0;
  let totalVentes = 0;
  let totalBenefices = 0;
  const byProduct = {};

  for (const movement of inRange) {
    const product = productMap[movement?.produitId];
    const quantity = Number(movement?.quantite) || 0;
    const unitPrice =
      movement?.prixUnitaire ??
      (movement.type === 'entree'
        ? product?.prixAchat ?? product?.prix ?? 0
        : product?.prixVente ?? product?.prix ?? 0);
    const total = Number(movement?.prixTotal ?? unitPrice * quantity);
    const key = movement.produitId;

    if (!byProduct[key]) {
      byProduct[key] = {
        produitId: key,
        nom: product?.nom || 'Produit',
        qteAchetee: 0,
        qteVendue: 0,
        totalAchats: 0,
        totalVentes: 0,
        benefice: 0,
      };
    }

    if (movement.type === 'entree') {
      qteAchetee += quantity;
      totalAchats += total;
      byProduct[key].qteAchetee += quantity;
      byProduct[key].totalAchats += total;
    } else {
      qteVendue += quantity;
      totalVentes += total;
      byProduct[key].qteVendue += quantity;
      byProduct[key].totalVentes += total;
      const purchaseCost = (product?.prixAchat ?? product?.prix ?? 0) * quantity;
      const margin = total - purchaseCost;
      totalBenefices += margin;
      byProduct[key].benefice += margin;
    }
  }

  return {
    qteAchetee,
    qteVendue,
    totalAchats,
    totalVentes,
    totalBenefices: totalBenefices || 0,
    nbMouvements: inRange.length,
    details: Object.values(byProduct),
  };
};
