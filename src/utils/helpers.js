export const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

export const formatDate = (dateString, format = 'FR') => {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  if (format === 'ISO') {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
};

export const formatCurrency = (amount, monnaie = 'FCFA') => {
  const n = Number(amount);
  if (Number.isNaN(n)) return `0 ${monnaie}`;
  if (monnaie === '€' || monnaie === '$') return `${n.toFixed(2)} ${monnaie}`;
  return `${Math.round(n).toLocaleString('fr-FR')} ${monnaie}`;
};

export const textScales = { petit: 0.9, normal: 1, grand: 1.15 };

export const validateProduct = (product) => {
  const errors = {};
  if (!product.nom || product.nom.trim() === '') {
    errors.nom = 'Le nom est requis';
  }
  if (!product.marque || product.marque.trim() === '') {
    errors.marque = 'La marque est requise';
  }
  if (product.prixAchat === undefined || product.prixAchat === '' || !Number.isFinite(Number(product.prixAchat)) || Number(product.prixAchat) < 0) {
    errors.prixAchat = "Le prix d'achat doit être positif";
  }
  if (product.prixVente === undefined || product.prixVente === '' || !Number.isFinite(Number(product.prixVente)) || Number(product.prixVente) < 0) {
    errors.prixVente = 'Le prix de vente doit être positif';
  }
  if (product.stockMin !== undefined && product.stockMin !== '' && (!Number.isFinite(Number(product.stockMin)) || Number(product.stockMin) < 0)) {
    errors.stockMin = 'Le seuil minimum doit être positif';
  }
  return errors;
};

export const validateMovement = (movement, maxStock) => {
  const errors = {};
  if (!movement.quantite || Number(movement.quantite) <= 0) {
    errors.quantite = 'La quantité doit être supérieure à 0';
  }
  if (movement.type === 'sortie' && Number(movement.quantite) > maxStock) {
    errors.quantite = 'Stock insuffisant';
  }
  return errors;
};
