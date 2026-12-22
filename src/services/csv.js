import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { getDocumentAsync } from 'expo-document-picker';
import { getStockForAllProducts, getAllMovements, addProduct } from './store';
import { updateSettings, getStockMinDefaut } from './settings';

export const isCsvAvailable = () => true;

export const csvNeedsInstall = () => false;

const escapeCsv = (v) => {
  const s = String(v ?? '');
  return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const buildProductsCsv = async () => {
  const products = await getStockForAllProducts();
  const header = 'nom;marque;caracteristiques;reference;prixAchat;prixVente;stockMin;categorie';
  const lines = products.map((p) =>
    [p.nom, p.marque, p.caracteristiques, p.reference, p.prixAchat, p.prixVente, p.stockMin, p.categorie].map(escapeCsv).join(';')
  );
  return [header, ...lines].join('\n');
};

export const buildMovementsCsv = async () => {
  const movements = await getAllMovements();
  const header = 'produitId;type;quantite;prixUnitaire;date;note';
  const lines = movements.map((m) =>
    [m.produitId, m.type, m.quantite, m.prixUnitaire ?? '', m.date, m.note ?? ''].map(escapeCsv).join(';')
  );
  return [header, ...lines].join('\n');
};

const markBackupDone = async () => {
  try {
    await updateSettings({ lastBackup: new Date().toISOString() });
  } catch {
    // L'export reste valable même si la date de sauvegarde n'a pas pu être enregistrée.
  }
};

const writeAndShare = async (filename, content) => {
  try {
    if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      await markBackupDone();
      return { success: true, uri: filename };
    }
    const baseDir = FileSystem.documentDirectory || FileSystem.cacheDirectory;
    if (!baseDir) {
      return { success: false, message: 'Stockage fichier indisponible sur cette plateforme' };
    }
    const uri = `${baseDir}${filename}`;
    await FileSystem.writeAsStringAsync(uri, content, { encoding: 'utf8' });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: filename });
    }
    await markBackupDone();
    return { success: true, uri };
  } catch (e) {
    return { success: false, message: e.message || "Échec de l'export" };
  }
};

export const exportProductsCsv = async () => writeAndShare('produits.csv', await buildProductsCsv());

export const exportMovementsCsv = async () => writeAndShare('mouvements.csv', await buildMovementsCsv());

const parseCsv = (text) => {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const headers = lines[0].split(';').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const cells = line.split(';');
    const obj = {};
    headers.forEach((h, i) => { obj[h] = (cells[i] || '').trim(); });
    return obj;
  });
};

export const importProductsCsv = async () => {
  const res = await getDocumentAsync({ type: 'text/*', copyToCacheDirectory: true });
  if (res.canceled) return { success: false, message: 'Import annulé' };
  const asset = res.assets[0];
  let text;
  if (Platform.OS === 'web' && asset?.file && typeof asset.file.text === 'function') {
    text = await asset.file.text();
  } else {
    text = await FileSystem.readAsStringAsync(asset.uri, { encoding: 'utf8' });
  }
  const rows = parseCsv(text);
  const seuilDefaut = await getStockMinDefaut();
  let count = 0;
  const errors = [];
  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i];
    if (!r.nom) { errors.push(`Ligne ${i + 2} : nom manquant`); continue; }
    try {
      await addProduct({
        nom: r.nom,
        marque: r.marque || '',
        caracteristiques: r.caracteristiques || '',
        reference: r.reference || r.nom,
        prixAchat: Number(r.prixAchat || 0),
        prixVente: Number(r.prixVente || r.prixAchat || 0),
        stockMin: Number(r.stockMin || seuilDefaut),
        categorie: r.categorie || 'PC',
      });
      count += 1;
    } catch (e) {
      errors.push(`Ligne ${i + 2} : ${e.message}`);
    }
  }
  return { success: true, count, errors };
};
