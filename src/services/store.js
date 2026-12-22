// Couche d'accès aux données — Supabase (Postgres + Auth + RLS).
// Les fonctions exposées gardent la même API que l'ancien stockage local
// (src/services/store-local.js) afin que les écrans ne changent pas.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase.js';
import { generateId } from '../utils/helpers.js';
import { getSettings } from './settings.js';
import {
  getStockForProduct as getStockForProductPure,
  getStockForAllProducts as getStockForAllProductsPure,
  getRecap as getRecapPure,
} from './store-computed.js';

export const STOCK_MIN = 1;
export const getStockMin = (product) => Number(product?.stockMin ?? STOCK_MIN);

const MOVEMENT_TYPES = ['entree', 'sortie', 'ajustement'];

const CACHE_KEYS = {
  products: '@cache_products_v1',
  movements: '@cache_movements_v1',
  orders: '@cache_orders_v1',
};

const safeTrim = (value, fallback = '') => (value ?? fallback).toString().trim();

// ── Cache local (consultation hors-ligne) ──────────────────────────────────

const readCache = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeCache = async (key, value) => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Cache facultatif : ne jamais faire échouer une lecture réseau réussie.
  }
};

const isNetworkError = (error) => {
  const code = String(error?.code || '');
  const message = String(error?.message || error?.error_description || '');
  return (
    /Failed to fetch|Network request failed|fetch failed|Load failed|NetworkError|ECONNREFUSED|ETIMEDOUT|ENOTFOUND/i.test(message) ||
    ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'NETWORK_ERROR'].includes(code) ||
    (error?.name === 'TypeError' && !code)
  );
};

// ── Messages d'erreur lisibles ─────────────────────────────────────────────

const NETWORK_MESSAGE =
  "Impossible de joindre la base de données. Vérifiez votre connexion Internet puis réessayez.";

const formatDbError = (error, fallback = 'Une erreur est survenue.') => {
  if (!error) return fallback;
  const message = String(error.message || error.error_description || '');
  const code = String(error.code || '');

  if (
    /Failed to fetch|Network request failed|fetch failed|NetworkError|Load failed|ECONNREFUSED|ETIMEDOUT/i.test(
      message
    ) ||
    error.name === 'TypeError'
  ) {
    return NETWORK_MESSAGE;
  }
  if (/JWT expired|invalid JWT|not authenticated|Authentification requise/i.test(message)) {
    return 'Session expirée. Reconnectez-vous.';
  }
  if (code === '42501' || /row-level security|permission denied/i.test(message)) {
    return "Action non autorisée pour votre rôle ou session expirée.";
  }
  if (/duplicate key/i.test(message)) {
    return 'Cet enregistrement existe déjà.';
  }
  return message || fallback;
};

const throwDb = (error, fallback) => {
  throw new Error(formatDbError(error, fallback));
};

// ── Mapping des lignes Postgres vers le modèle de l'app ────────────────────

const mapProduct = (row) => ({
  id: row.id,
  nom: row.nom,
  marque: row.marque || '',
  caracteristiques: row.caracteristiques || '',
  reference: row.reference || '',
  prix: Number(row.prix ?? 0),
  prixAchat: Number(row.prix_achat ?? 0),
  prixVente: Number(row.prix_vente ?? 0),
  stockMin: Number(row.stock_min ?? 0),
  categorie: row.categorie || 'PC',
  createdAt: row.created_at,
});

const mapMovement = (row) => ({
  id: row.id,
  produitId: row.produit_id,
  type: row.type,
  quantite: Number(row.quantite ?? 0),
  prixUnitaire: Number(row.prix_unitaire ?? 0),
  prixTotal: Number(row.prix_total ?? 0),
  date: row.date,
  note: row.note || '',
});

const mapOrder = (row) => ({
  id: row.id,
  type: row.type,
  marque: row.marque,
  caracteristiques: row.caracteristiques || '',
  quantite: Number(row.quantite ?? 0),
  prixEstime: Number(row.prix_estime ?? 0),
  client: row.client || '',
  datePrevue: row.date_prevue,
  statut: row.statut,
  createdAt: row.created_at,
});

// ── Lecture ─────────────────────────────────────────────────────────────────

export const getProducts = async () => {
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) {
      if (isNetworkError(error)) {
        const cached = await readCache(CACHE_KEYS.products);
        if (cached) return cached;
      }
      throwDb(error, 'Impossible de charger les produits.');
    }
    const products = (data || []).map(mapProduct);
    await writeCache(CACHE_KEYS.products, products);
    return products;
  } catch (error) {
    if (isNetworkError(error)) {
      const cached = await readCache(CACHE_KEYS.products);
      if (cached) return cached;
    }
    throw error;
  }
};

export const getMovements = async () => {
  try {
    const { data, error } = await supabase
      .from('movements')
      .select('*')
      .order('date', { ascending: true });
    if (error) {
      if (isNetworkError(error)) {
        const cached = await readCache(CACHE_KEYS.movements);
        if (cached) return cached;
      }
      throwDb(error, 'Impossible de charger les mouvements.');
    }
    const movements = (data || []).map(mapMovement);
    await writeCache(CACHE_KEYS.movements, movements);
    return movements;
  } catch (error) {
    if (isNetworkError(error)) {
      const cached = await readCache(CACHE_KEYS.movements);
      if (cached) return cached;
    }
    throw error;
  }
};

const fetchOrders = async () => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('date_prevue', { ascending: true });
    if (error) {
      if (isNetworkError(error)) {
        const cached = await readCache(CACHE_KEYS.orders);
        if (cached) return cached;
      }
      throwDb(error, 'Impossible de charger les commandes.');
    }
    const orders = (data || []).map(mapOrder);
    await writeCache(CACHE_KEYS.orders, orders);
    return orders;
  } catch (error) {
    if (isNetworkError(error)) {
      const cached = await readCache(CACHE_KEYS.orders);
      if (cached) return cached;
    }
    throw error;
  }
};

export const getStockForAllProducts = async () => {
  const [products, movements] = await Promise.all([getProducts(), getMovements()]);
  return getStockForAllProductsPure(products, movements);
};

export const getStockForProduct = async (productId) => {
  const movements = await getMovements();
  return getStockForProductPure(productId, movements);
};

export const getProductById = async (id) => {
  const { data, error } = await supabase.from('products').select('*').eq('id', id).maybeSingle();
  if (error) throwDb(error, 'Impossible de charger le produit.');
  return data ? mapProduct(data) : null;
};

// ── Produits : écriture ─────────────────────────────────────────────────────

const normalizeReference = (productData, existing = {}) => {
  return safeTrim(
    productData.reference ||
      existing.reference ||
      productData.marque ||
      existing.marque ||
      productData.nom ||
      existing.nom
  );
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
  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
    throw new Error('Le prix d’achat doit être un nombre positif ou nul.');
  }
  if (!Number.isFinite(salePrice) || salePrice < 0) {
    throw new Error('Le prix de vente doit être un nombre positif ou nul.');
  }
  if (
    requestedMin !== undefined &&
    requestedMin !== '' &&
    (!Number.isFinite(Number(requestedMin)) || Number(requestedMin) < 0)
  ) {
    throw new Error('Le seuil minimum doit être un nombre positif ou nul.');
  }
  if (
    requestedQty !== undefined &&
    requestedQty !== '' &&
    (!Number.isFinite(Number(requestedQty)) || Number(requestedQty) < 0)
  ) {
    throw new Error('La quantité initiale doit être un nombre positif ou nul.');
  }

  const settings = await getSettings();
  const defaultMin = Number(settings.stockMinDefaut ?? STOCK_MIN);
  const stockMin = Number(productData.stockMin ?? productData.seuil ?? defaultMin);
  const id = generateId();
  const payload = {
    id,
    nom: safeTrim(productData.nom),
    marque: safeTrim(productData.marque),
    caracteristiques: safeTrim(productData.caracteristiques),
    reference: normalizeReference(productData),
    prix: salePrice,
    prix_achat: purchasePrice,
    prix_vente: salePrice,
    stock_min: Number.isFinite(stockMin) ? stockMin : defaultMin,
    categorie: normalizeCategorie(productData),
  };

  const { data, error } = await supabase.from('products').insert(payload).select().single();
  if (error) throwDb(error, "Le produit n'a pas pu être enregistré.");
  const product = mapProduct(data);

  const qty = Number(requestedQty);
  if (Number.isFinite(qty) && qty > 0) {
    const rpc = await supabase.rpc('create_movement', {
      p_id: generateId(),
      p_produit_id: product.id,
      p_type: 'entree',
      p_quantite: qty,
      p_prix_unitaire: product.prixAchat,
      p_prix_total: product.prixAchat * qty,
      p_note: 'Réception initiale',
    });
    if (rpc.error) {
      // Nettoyage best-effort pour ne pas laisser un produit sans stock initial.
      await supabase.from('products').delete().eq('id', product.id);
      throwDb(rpc.error, "La quantité initiale n'a pas pu être enregistrée.");
    }
  }

  return product;
};

export const updateProduct = async (id, productData) => {
  const existing = await getProductById(id);
  if (!existing) return null;
  const nextMin = productData.stockMin !== undefined ? Number(productData.stockMin) : existing.stockMin;
  const nextPurchasePrice = Number(productData.prixAchat ?? existing.prixAchat ?? existing.prix ?? 0);
  const nextSalePrice = Number(productData.prixVente ?? productData.prix ?? existing.prixVente ?? existing.prix ?? 0);
  if (!Number.isFinite(nextPurchasePrice) || nextPurchasePrice < 0) {
    throw new Error('Le prix d’achat doit être un nombre positif ou nul.');
  }
  if (!Number.isFinite(nextSalePrice) || nextSalePrice < 0) {
    throw new Error('Le prix de vente doit être un nombre positif ou nul.');
  }
  if (!Number.isFinite(nextMin) || nextMin < 0) {
    throw new Error('Le seuil minimum doit être un nombre positif ou nul.');
  }

  const patch = {
    nom: safeTrim(productData.nom, existing.nom),
    marque: safeTrim(productData.marque ?? existing.marque),
    caracteristiques: safeTrim(productData.caracteristiques ?? existing.caracteristiques),
    reference: normalizeReference(productData, existing),
    prix: nextSalePrice,
    prix_achat: nextPurchasePrice,
    prix_vente: nextSalePrice,
    stock_min: nextMin,
    categorie: normalizeCategorie(productData, existing),
  };

  const { data, error } = await supabase
    .from('products')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error) throwDb(error, "Le produit n'a pas pu être modifié.");
  return data ? mapProduct(data) : null;
};

export const updateProductStockMin = async (id, stockMin) => {
  const n = Number(stockMin);
  if (!Number.isFinite(n) || n < 0) return { success: false, message: 'Seuil invalide' };
  const { data, error } = await supabase
    .from('products')
    .update({ stock_min: n })
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error) return { success: false, message: formatDbError(error, 'Modification impossible') };
  if (!data) return { success: false, message: 'Produit introuvable' };
  return { success: true, product: mapProduct(data) };
};

export const deleteProduct = async (id) => {
  const { count, error: countError } = await supabase
    .from('movements')
    .select('id', { count: 'exact', head: true })
    .eq('produit_id', id);
  if (countError) return { success: false, message: formatDbError(countError, 'Vérification impossible') };
  if ((count ?? 0) > 0) {
    return { success: false, message: 'Impossible de supprimer : des mouvements existent pour ce produit' };
  }
  const { data, error } = await supabase.from('products').delete().eq('id', id).select('id');
  if (error) return { success: false, message: formatDbError(error, 'Suppression impossible') };
  if (!data || data.length === 0) return { success: false, message: 'Produit non trouvé' };
  return { success: true };
};

// ── Mouvements ──────────────────────────────────────────────────────────────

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

  let product;
  try {
    product = await getProductById(movementData.produitId);
  } catch (error) {
    return { success: false, message: error?.message || 'Produit introuvable' };
  }
  if (!product) {
    return { success: false, message: 'Produit non trouvé' };
  }

  const isAjustement = movementData.type === 'ajustement';
  const defaultPrice = isAjustement
    ? 0
    : movementData.type === 'entree'
      ? product.prixAchat ?? product.prix ?? 0
      : product.prixVente ?? product.prix ?? 0;
  const prixUnitaire = Number(movementData.prixUnitaire ?? defaultPrice ?? 0);
  if (!isAjustement && (!Number.isFinite(prixUnitaire) || prixUnitaire < 0)) {
    return { success: false, message: 'Le prix doit être un nombre positif ou nul' };
  }
  const note = movementData.note ? String(movementData.note).trim() : '';

  const { data, error } = await supabase.rpc('create_movement', {
    p_id: generateId(),
    p_produit_id: movementData.produitId,
    p_type: movementData.type,
    p_quantite: quantite,
    p_prix_unitaire: isAjustement ? 0 : prixUnitaire,
    p_prix_total: isAjustement ? 0 : prixUnitaire * quantite,
    p_note: note,
  });
  if (error) {
    return { success: false, message: formatDbError(error, "Le mouvement n'a pas pu être enregistré.") };
  }
  return { success: true, movement: mapMovement(data) };
};

export const deleteMovement = async (id) => {
  const { data, error } = await supabase.from('movements').delete().eq('id', id).select('id');
  if (error) return { success: false, message: formatDbError(error, 'Suppression impossible') };
  if (!data || data.length === 0) return { success: false, message: 'Mouvement introuvable' };
  return { success: true };
};

export const getMovementsForProduct = async (productId) => {
  const { data, error } = await supabase
    .from('movements')
    .select('*')
    .eq('produit_id', productId)
    .order('date', { ascending: false });
  if (error) throwDb(error, 'Impossible de charger les mouvements du produit.');
  return (data || []).map(mapMovement);
};

export const getAllMovements = async () => {
  const { data, error } = await supabase
    .from('movements')
    .select('*')
    .order('date', { ascending: false });
  if (error) throwDb(error, 'Impossible de charger les mouvements.');
  return (data || []).map(mapMovement);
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

// ── Commandes ───────────────────────────────────────────────────────────────

export const getAllOrders = async () => fetchOrders();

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
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dateOnly) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== dateOnly
  ) {
    throw new Error('La date prévue est invalide. Utilisez le format AAAA-MM-JJ.');
  }
  if (orderData.type === 'commande' && !String(orderData.client || '').trim()) {
    throw new Error('Le nom du client est requis.');
  }

  const payload = {
    id: generateId(),
    type: orderData.type,
    marque,
    caracteristiques: String(orderData.caracteristiques || '').trim(),
    quantite,
    prix_estime: prixEstime,
    client: String(orderData.client || '').trim(),
    date_prevue: parsedDate.toISOString(),
    statut: 'prevu',
  };
  const { data, error } = await supabase.from('orders').insert(payload).select().single();
  if (error) throwDb(error, "La commande n'a pas pu être enregistrée.");
  return mapOrder(data);
};

export const updateOrderStatus = async (id, statut) => {
  const { data, error } = await supabase
    .from('orders')
    .update({ statut })
    .eq('id', id)
    .select()
    .maybeSingle();
  if (error) throwDb(error, 'Le statut de la commande n’a pas pu être mis à jour.');
  return data ? mapOrder(data) : null;
};

export const deleteOrder = async (id) => {
  const { data, error } = await supabase.from('orders').delete().eq('id', id).select('id');
  if (error) throwDb(error, 'La commande n’a pas pu être supprimée.');
  if (!data || data.length === 0) {
    throw new Error('Suppression non autorisée ou commande introuvable.');
  }
  return { success: true };
};

// ── Réinitialisation / alertes ──────────────────────────────────────────────

export const resetData = async () => {
  // Ordre imposé par la clé étrangère movements.produit_id → products.id
  const orders = await supabase.from('orders').delete().neq('id', '');
  if (orders.error) throwDb(orders.error, 'Réinitialisation impossible.');
  const movements = await supabase.from('movements').delete().neq('id', '');
  if (movements.error) throwDb(movements.error, 'Réinitialisation impossible.');
  const products = await supabase.from('products').delete().neq('id', '');
  if (products.error) throwDb(products.error, 'Réinitialisation impossible.');
  await Promise.all(Object.values(CACHE_KEYS).map((key) => AsyncStorage.removeItem(key).catch(() => {})));
  return { success: true };
};

export const getAlertProducts = async () => {
  const products = await getStockForAllProducts();
  const settings = await getSettings();
  if (settings.alertesActive === false) return [];
  return products.filter((p) => p.stock <= getStockMin(p));
};
