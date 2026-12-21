import AsyncStorage from '@react-native-async-storage/async-storage';

// ── AsyncStorage : global override pour les tests ────────────────────────
// Les tests peuvent définir globalThis.__AsyncStorage__ = mock avant d'importer
// ce module. Sinon, on utilise l'import par défaut.
const AsyncStorageModule = globalThis.__AsyncStorage__ || AsyncStorage;

import { generateId } from '../utils/helpers.js';
import { getSettings } from './settings.js';
import { stockDelta, getStockForProduct as getStockForProductPure, getStockForAllProducts as getStockForAllProductsPure, getRecap as getRecapPure } from './store-computed.js';

const PRODUCTS_KEY = '@products';
const MOVEMENTS_KEY = '@movements';
const ORDERS_KEY = '@orders';

export const STOCK_MIN = 1;
export const getStockMin = (product) => Number(product?.stockMin ?? STOCK_MIN);

// ── Fonctions internes (utilisées par les tests unitaires) ───────────────
export const getProducts = async () => {
  if (productsCache) return productsCache;
  const data = await AsyncStorageModule.getItem(PRODUCTS_KEY);
  productsCache = data ? JSON.parse(data) : [];
  return productsCache;
};

export const getStockForAllProducts = async () => {
  const [products, movements] = await Promise.all([getProducts(), getMovements()]);
  return getStockForAllProductsPure(products, movements);
};

export const getStockForProduct = async (productId) => {
  const movements = await getMovements();
  return getStockForProductPure(productId, movements);
};

const MOVEMENT_TYPES = ['entree', 'sortie', 'ajustement'];

let productsCache = null;
let movementsCache = null;
let ordersCache = null;

// ── Fonctions internes pour tests ────────────────────────────────────────
export const getMovements = async () => {
  if (movementsCache) return movementsCache;
  const data = await AsyncStorageModule.getItem(MOVEMENTS_KEY);
  movementsCache = data ? JSON.parse(data) : [];
  return movementsCache;
};

const saveProducts = async (products) => {
  await AsyncStorageModule.setItem(PRODUCTS_KEY, JSON.stringify(products));
  productsCache = products;
};

const saveMovements = async (movements) => {
  await AsyncStorageModule.setItem(MOVEMENTS_KEY, JSON.stringify(movements));
  movementsCache = movements;
};

const getOrders = async () => {
  if (ordersCache) return ordersCache;
  const data = await AsyncStorageModule.getItem(ORDERS_KEY);
  ordersCache = data ? JSON.parse(data) : [];
  return ordersCache;
};

const saveOrders = async (orders) => {
  await AsyncStorageModule.setItem(ORDERS_KEY, JSON.stringify(orders));
  ordersCache = orders;
};

const safeTrim = (value, fallback = '') => (value ?? fallback).toString().trim();

const normalizeReference = (productData, existing = {}) => {
  const ref = safeTrim(productData.reference || existing.reference || productData.marque || existing.marque || productData.nom || existing.nom);
  return ref;
};

const normalizeCategorie = (productData, existing = {}) => {
  const cat = safeTrim(productData.categorie ?? existing.categorie ?? 'PC');
  return cat || 'PC';
};

export const addProduct = async (productData) => {
  const purchasePrice = Number(productData.prixAchat ?? productData.prix ?? 0);
  const salePrice = Number(productData.prixVente ?? productData.prix ?? productData.prixAchat ?? 0);
  const requestedMin = productData.stockMin ?? productData.seuil;
  const requestedQty = productData.quantite;
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) throw new Error('Le prix d’achat doit être un nombre positif ou nul.');
  if (!Number.isFinite(salePrice) || salePrice < 0) throw new Error('Le prix de vente doit être un nombre positif ou nul.');
  if (requestedMin !== undefined && requestedMin !== '' && (!Number.isFinite(Number(requestedMin)) || Number(requestedMin) < 0)) {
    throw new Error('Le seuil minimum doit être un nombre positif ou nul.');
  }
  if (requestedQty !== undefined && requestedQty !== '' && (!Number.isFinite(Number(requestedQty)) || Number(requestedQty) < 0)) {
    throw new Error('La quantité initiale doit être un nombre positif ou nul.');
  }
  const products = await getProducts();
  const settings = await getSettings();
  const defaultMin = Number(settings.stockMinDefaut ?? STOCK_MIN);
  const stockMin = Number(productData.stockMin ?? productData.seuil ?? defaultMin);
  const product = {
    id: generateId(),
    nom: safeTrim(productData.nom),
    marque: safeTrim(productData.marque),
    caracteristiques: safeTrim(productData.caracteristiques),
    reference: normalizeReference(productData),
    prix: salePrice,
    prixAchat: purchasePrice,
    prixVente: salePrice,
    stockMin: Number.isFinite(stockMin) ? stockMin : defaultMin,
    categorie: normalizeCategorie(productData),
    createdAt: new Date().toISOString(),
  };
  products.push(product);
  await saveProducts(products);

  const qty = Number(requestedQty);
  if (Number.isFinite(qty) && qty > 0) {
    const movements = await getMovements();
    const movement = {
      id: generateId(),
      produitId: product.id,
      type: 'entree',
      quantite: qty,
      prixUnitaire: product.prixAchat,
      prixTotal: product.prixAchat * qty,
      date: new Date().toISOString(),
      note: 'Réception initiale',
    };
    movements.push(movement);
    await saveMovements(movements);
  }

  return product;
};

export const updateProduct = async (id, productData) => {
  const products = await getProducts();
  const index = products.findIndex((p) => p.id === id);
  if (index === -1) return null;
  const existing = products[index];
  const nextMin = productData.stockMin !== undefined ? Number(productData.stockMin) : existing.stockMin;
  const nextPurchasePrice = Number(productData.prixAchat ?? existing.prixAchat ?? existing.prix ?? 0);
  const nextSalePrice = Number(productData.prixVente ?? productData.prix ?? existing.prixVente ?? existing.prix ?? 0);
  if (!Number.isFinite(nextPurchasePrice) || nextPurchasePrice < 0) throw new Error('Le prix d’achat doit être un nombre positif ou nul.');
  if (!Number.isFinite(nextSalePrice) || nextSalePrice < 0) throw new Error('Le prix de vente doit être un nombre positif ou nul.');
  if (!Number.isFinite(nextMin) || nextMin < 0) throw new Error('Le seuil minimum doit être un nombre positif ou nul.');
  products[index] = {
    ...existing,
    nom: safeTrim(productData.nom, existing.nom),
    marque: safeTrim(productData.marque ?? existing.marque),
    caracteristiques: safeTrim(productData.caracteristiques ?? existing.caracteristiques),
    reference: normalizeReference(productData, existing),
    prix: nextSalePrice,
    prixAchat: nextPurchasePrice,
    prixVente: nextSalePrice,
    stockMin: nextMin,
    categorie: normalizeCategorie(productData, existing),
  };
  await saveProducts(products);
  return products[index];
};

export const updateProductStockMin = async (id, stockMin) => {
  const n = Number(stockMin);
  if (!Number.isFinite(n) || n < 0) return { success: false, message: 'Seuil invalide' };
  const products = await getProducts();
  const idx = products.findIndex((p) => p.id === id);
  if (idx === -1) return { success: false, message: 'Produit introuvable' };
  products[idx].stockMin = n;
  await saveProducts(products);
  return { success: true, product: products[idx] };
};

export const deleteProduct = async (id) => {
  const products = await getProducts();
  const product = products.find((p) => p.id === id);
  if (!product) {
    return { success: false, message: 'Produit non trouvé' };
  }
  const movements = await getMovements();
  const hasMovements = movements.some((m) => m.produitId === id);
  if (hasMovements) {
    return { success: false, message: 'Impossible de supprimer : des mouvements existent pour ce produit' };
  }
  const filtered = products.filter((p) => p.id !== id);
  await saveProducts(filtered);
  return { success: true };
};

export const getProductById = async (id) => {
  const products = await getProducts();
  return products.find((p) => p.id === id) || null;
};

// stockDelta, getStockForProduct, getStockForAllProducts, getAlertProducts,
// getDashboardStats et getRecap sont fournis par store-computed.js .

export const addMovement = async (movementData) => {
  if (!movementData || !MOVEMENT_TYPES.includes(movementData.type)) {
    return { success: false, message: 'Type de mouvement invalide' };
  }
  if (!movementData.produitId) {
    return { success: false, message: 'Produit requis' };
  }
  const quantite = Number(movementData.quantite);
  if (!Number.isFinite(quantite) || quantite === 0) {
    return { success: false, message: 'La quantité doit être différente de 0' };
  }
  if (movementData.type !== 'ajustement' && quantite < 0) {
    return { success: false, message: 'La quantité doit être supérieure à 0' };
  }
  const products = await getProducts();
  const movements = await getMovements();
  const product = products.find((p) => p.id === movementData.produitId);
  if (!product) {
    return { success: false, message: 'Produit non trouvé' };
  }
  const isAjustement = movementData.type === 'ajustement';
  const defaultPrice = isAjustement
    ? 0
    : movementData.type === 'entree'
      ? (product.prixAchat ?? product.prix ?? 0)
      : (product.prixVente ?? product.prix ?? 0);
  const prixUnitaire = Number(movementData.prixUnitaire ?? defaultPrice ?? 0);
  if (!isAjustement && (!Number.isFinite(prixUnitaire) || prixUnitaire < 0)) {
    return { success: false, message: 'Le prix doit être un nombre positif ou nul' };
  }
  const stock = getStockForProductPure(movementData.produitId, movements);
  if (movementData.type === 'sortie' && quantite > stock) {
    return { success: false, message: 'Stock insuffisant' };
  }
  if (isAjustement && stock + quantite < 0) {
    return { success: false, message: 'Cet ajustement ne peut pas rendre le stock négatif' };
  }
  const movement = {
    id: generateId(),
    produitId: movementData.produitId,
    type: movementData.type,
    quantite: quantite,
    prixUnitaire,
    prixTotal: prixUnitaire * quantite,
    date: new Date().toISOString(),
    note: movementData.note ? movementData.note.trim() : '',
  };
  movements.push(movement);
  await saveMovements(movements);
  // Note: notifyStockChange removed to avoid React Native dependency in tests
  return { success: true, movement };
};

export const deleteMovement = async (id) => {
  const movements = await getMovements();
  const exists = movements.some((m) => m.id === id);
  if (!exists) {
    return { success: false, message: 'Mouvement introuvable' };
  }
  await saveMovements(movements.filter((m) => m.id !== id));
  return { success: true };
};

export const getMovementsForProduct = async (productId) => {
  const movements = await getMovements();
  return movements
    .filter((m) => m.produitId === productId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};

export const getAllMovements = async () => {
  const movements = await getMovements();
  return [...movements].sort((a, b) => new Date(b.date) - new Date(a.date));
};

export const getRecentMovements = async (limit = 5) => {
  const [movements, products] = await Promise.all([getAllMovements(), getProducts()]);
  return movements.slice(0, limit).map((m) => ({
    ...m,
    product: products.find((p) => p.id === m.produitId) || null,
  }));
};

export const getDashboardStats = async () => {
  const [products, movements] = await Promise.all([getStockForAllProducts(), getMovements()]);
  let totalAchete = 0;
  let totalVendu = 0;
  movements.forEach((m) => {
    const qty = Number(m.quantite) || 0;
    if (m.type === 'entree') totalAchete += qty;
    else if (m.type === 'sortie') totalVendu += qty;
  });
  const stockRestant = products.reduce((acc, p) => acc + p.stock, 0);
  const stockTotal = totalAchete;
  return { stockTotal, totalVendu, stockRestant, nbProduits: products.length };
};

export const getRecap = async (period) => {
  const [movements, products] = await Promise.all([getMovements(), getProducts()]);
  return getRecapPure(products, movements, period);
};

export const getAllOrders = async () => {
  const orders = await getOrders();
  return [...orders].sort((a, b) => new Date(a.datePrevue) - new Date(b.datePrevue));
};

export const addOrder = async (orderData) => {
  if (!orderData || !['achat', 'commande'].includes(orderData.type)) {
    throw new Error('Type de commande invalide.');
  }
  const marque = String(orderData.marque || '').trim();
  const quantite = Number(orderData.quantite);
  const prixEstime = Number(orderData.prixEstime ?? 0);
  const dateString = String(orderData.datePrevue || '');
  const dateOnly = dateString.slice(0, 10);
  const parsedDate = new Date(`${dateOnly}T00:00:00.000Z`);
  if (!marque) throw new Error('La marque est requise.');
  if (!Number.isFinite(quantite) || quantite <= 0) throw new Error('La quantité doit être supérieure à zéro.');
  if (!Number.isFinite(prixEstime) || prixEstime < 0) throw new Error('Le prix estimé doit être positif ou nul.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly) || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dateOnly) {
    throw new Error('La date prévue est invalide. Utilisez le format AAAA-MM-JJ.');
  }
  if (orderData.type === 'commande' && !String(orderData.client || '').trim()) {
    throw new Error('Le nom du client est requis.');
  }
  const orders = await getOrders();
  const order = {
    id: generateId(),
    type: orderData.type,
    marque,
    caracteristiques: String(orderData.caracteristiques || '').trim(),
    quantite,
    prixEstime,
    client: String(orderData.client || '').trim(),
    datePrevue: parsedDate.toISOString(),
    statut: 'prevu',
    createdAt: new Date().toISOString(),
  };
  orders.push(order);
  await saveOrders(orders);
  return order;
};

export const updateOrderStatus = async (id, statut) => {
  const orders = await getOrders();
  const index = orders.findIndex((o) => o.id === id);
  if (index === -1) return null;
  orders[index].statut = statut;
  await saveOrders(orders);
  return orders[index];
};

export const deleteOrder = async (id) => {
  const orders = await getOrders();
  await saveOrders(orders.filter((o) => o.id !== id));
  return { success: true };
};

export const resetData = async () => {
  await Promise.all([AsyncStorageModule.removeItem(PRODUCTS_KEY), AsyncStorageModule.removeItem(MOVEMENTS_KEY), AsyncStorageModule.removeItem(ORDERS_KEY)]);
  productsCache = null;
  movementsCache = null;
  ordersCache = null;
  return { success: true };
};

// ── Alertes ───────────────────────────────────────────────────────────────
export const getAlertProducts = async () => {
  const products = await getStockForAllProducts();
  const settings = await getSettings();
  if (settings.alertesActive === false) return [];
  return products.filter((p) => p.stock <= getStockMin(p));
};
