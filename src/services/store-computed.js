/**
 * store-computed.js — façade de compatibilité.
 *
 * Les calculs purs vivent dans src/domain/stock.js (domaine, sans dépendance
 * aux stockages). Ce module les réexporte pour que l'UI et les tests existants
 * continuent de fonctionner sans changement d'API.
 */

export {
  stockDelta,
  getStockForProduct,
  getStockForAllProducts,
  getAlertProducts,
  getDashboardStats,
  getRecap,
} from '../domain/stock.js';