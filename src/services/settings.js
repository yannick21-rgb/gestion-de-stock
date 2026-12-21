// ── AsyncStorage : global override pour les tests ────────────────────────
// Les tests peuvent définir globalThis.__AsyncStorage__ = mock avant d'importer
// ce module. Sinon, on utilise l'import par défaut.
const getAsyncStorage = async () => globalThis.__AsyncStorage__ || (await import('@react-native-async-storage/async-storage')).default;

const SETTINGS_KEY = '@settings_v1';

export const defaultSettings = {
  langue: 'fr',
  monnaie: 'FCFA',
  formatDate: 'FR',
  tailleTexte: 'normal',
  theme: 'system',
  notifRupture: true,
  notifSeuilBas: true,
  recapQuotidien: false,
  recapHeure: '20:00',
  pushToken: null,
  stockMinDefaut: 2,
  alertesActive: true,
  categories: ['PC'],
  uniteDefaut: 'pièce',
  scanSon: true,
  scanVibration: true,
  lastBackup: null,
};

export const getSettings = async () => {
  const AsyncStorageModule = await getAsyncStorage();
  const raw = await AsyncStorageModule.getItem(SETTINGS_KEY);
  if (!raw) return { ...defaultSettings };
  try {
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch {
    return { ...defaultSettings };
  }
};

export const saveSettings = async (settings) => {
  const AsyncStorageModule = await getAsyncStorage();
  await AsyncStorageModule.setItem(SETTINGS_KEY, JSON.stringify(settings));
  return settings;
};

export const updateSettings = async (patch) => {
  const current = await getSettings();
  const next = { ...current, ...patch };
  await saveSettings(next);
  return next;
};

export const resetSettings = async () => {
  const AsyncStorageModule = await getAsyncStorage();
  await AsyncStorageModule.removeItem(SETTINGS_KEY);
  return { ...defaultSettings };
};

export const getStockMinDefaut = async () => {
  const s = await getSettings();
  return Number(s.stockMinDefaut ?? 2);
};
