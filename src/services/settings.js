// Paramètres de la boutique — partagés via Supabase (`app_settings`),
// avec cache local AsyncStorage pour un démarrage/usage hors-ligne.
//
// Les tests unitaires locaux (store-local) n'ont pas de session Supabase :
// getSettings retombe simplement sur le cache local ou les valeurs par défaut.

const getAsyncStorage = async () => globalThis.__AsyncStorage__ || (await import('@react-native-async-storage/async-storage')).default;

const SETTINGS_KEY = '@settings_v1';
const SETTINGS_ROW_ID = 'default';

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

const mergeDefaults = (value) => ({
  ...defaultSettings,
  ...(value && typeof value === 'object' ? value : {}),
});

const readCache = async () => {
  try {
    const AsyncStorageModule = await getAsyncStorage();
    const raw = await AsyncStorageModule.getItem(SETTINGS_KEY);
    if (!raw) return null;
    return mergeDefaults(JSON.parse(raw));
  } catch {
    return null;
  }
};

const writeCache = async (settings) => {
  try {
    const AsyncStorageModule = await getAsyncStorage();
    await AsyncStorageModule.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Le cache local est optionnel : une erreur de stockage ne doit pas bloquer l'app.
  }
};

const getRemoteClient = async () => {
  try {
    const { supabase } = await import('./supabase.js');
    const { data } = await supabase.auth.getSession();
    if (!data?.session) return null;
    return supabase;
  } catch {
    return null;
  }
};

const fetchRemoteSettings = async () => {
  const supabase = await getRemoteClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('app_settings')
    .select('data')
    .eq('id', SETTINGS_ROW_ID)
    .maybeSingle();
  if (error) throw error;
  return data?.data ? mergeDefaults(data.data) : null;
};

const pushRemoteSettings = async (settings) => {
  const supabase = await getRemoteClient();
  if (!supabase) {
    const error = new Error('Connexion requise pour enregistrer les paramètres partagés.');
    error.code = 'NOT_AUTHENTICATED';
    throw error;
  }
  const { data, error } = await supabase
    .from('app_settings')
    .update({ data: settings })
    .eq('id', SETTINGS_ROW_ID)
    .select('data')
    .maybeSingle();
  if (error) {
    if (String(error.code) === '42501' || /réservée au gérant|row-level security/i.test(String(error.message || ''))) {
      const denied = new Error('Action réservée au gérant pour les réglages partagés.');
      denied.code = 'FORBIDDEN';
      throw denied;
    }
    throw error;
  }
  if (!data) {
    const missing = new Error('Paramètres partagés introuvables. Contactez le gérant.');
    missing.code = 'NOT_FOUND';
    throw missing;
  }
  return mergeDefaults(data?.data ?? settings);
};

export const getSettings = async () => {
  try {
    const remote = await fetchRemoteSettings();
    if (remote) {
      await writeCache(remote);
      return remote;
    }
  } catch {
    // Réseau indisponible ou table momentanément inaccessible : on utilise le cache.
  }
  const cached = await readCache();
  return cached || { ...defaultSettings };
};

export const saveSettings = async (settings) => {
  const next = mergeDefaults(settings);
  const saved = await pushRemoteSettings(next);
  await writeCache(saved);
  return saved;
};

export const updateSettings = async (patch) => {
  const current = await getSettings();
  const next = mergeDefaults({ ...current, ...patch });
  const saved = await pushRemoteSettings(next);
  await writeCache(saved);
  return saved;
};

export const resetSettings = async () => {
  const defaults = { ...defaultSettings, categories: [...defaultSettings.categories] };
  const saved = await pushRemoteSettings(defaults);
  await writeCache(saved);
  return saved;
};

export const getStockMinDefaut = async () => {
  const s = await getSettings();
  return Number(s.stockMinDefaut ?? 2);
};
