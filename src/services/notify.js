import { Platform } from 'react-native';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { getSettings, updateSettings } from './settings';

let Notifications = null;
try {
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

const isExpoGo = Constants.appOwnership === 'expo';
let initialized = false;

export const isNotifyAvailable = () => !!Notifications && !isExpoGo && Device.isDevice;

export const initNotifications = async () => {
  if (!Notifications || initialized) return false;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('alerts', {
        name: 'Alertes stock',
        description: 'Seuil bas et ruptures de stock',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        enableVibrate: true,
      });
      await Notifications.setNotificationChannelAsync('recap', {
        name: 'Récap quotidien',
        description: 'Résumé des mouvements chaque soir',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    initialized = true;
    return true;
  } catch {
    return false;
  }
};

export const requestNotifyPermissions = async () => {
  if (!Notifications) return { success: false, message: 'Module notifications non disponible' };
  if (isExpoGo) return { success: false, message: 'Push distant non dispo en Expo Go (SDK 53+). Utilisez un dev build.' };
  if (!Device.isDevice) return { success: false, message: 'Notifications : appareil physique requis' };
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: true, allowSound: true },
    });
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return { success: false, message: 'Permission notifications refusée' };
  return { success: true };
};

const localNotify = async (title, body, channelId = 'alerts', data = {}) => {
  if (!Notifications) return false;
  try {
    await initNotifications();
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data, sound: true },
      trigger: channelId ? { channelId } : null,
    });
    return true;
  } catch {
    try {
      await Notifications.scheduleNotificationAsync({ content: { title, body, data }, trigger: null });
      return true;
    } catch {
      return false;
    }
  }
};

export const notifySeuilBas = (product, stock) =>
  localNotify(
    'Stock bas',
    `${product?.nom || 'Produit'} : ${stock} restant(s) (seuil ${product?.stockMin ?? '?'}) — pensez à réapprovisionner`,
    'alerts',
    { type: 'seuil', produitId: product?.id }
  );

export const notifyRupture = (product) =>
  localNotify(
    'Rupture de stock',
    `${product?.nom || 'Produit'} est en rupture — vente bloquée`,
    'alerts',
    { type: 'rupture', produitId: product?.id }
  );

export const notifyRetourNormal = (product, stock) =>
  localNotify(
    'Stock rétabli',
    `${product?.nom || 'Produit'} : stock remonté à ${stock}`,
    'alerts',
    { type: 'retour', produitId: product?.id }
  );

export const notifyStockChange = async (product, newStock, prevStock = null) => {
  try {
    const s = await getSettings();
    if (s.alertesActive === false) return;
    const name = product?.nom || 'Produit';
    const min = Number(product?.stockMin ?? 0);
    if (newStock <= 0) {
      if (!s.notifRupture) return;
      if (prevStock !== null && prevStock <= 0) return;
      await notifyRupture(product || { nom: name });
      return;
    }
    if (newStock <= min) {
      if (s.notifSeuilBas === false) return;
      if (prevStock !== null && prevStock <= min) return;
      await notifySeuilBas(product || { nom: name }, newStock);
      return;
    }
    if (prevStock !== null && prevStock <= min) {
      await notifyRetourNormal(product || { nom: name }, newStock);
    }
  } catch {
    return;
  }
};

export const scheduleRecapQuotidien = async () => {
  if (!Notifications || isExpoGo) return { success: false };
  try {
    await initNotifications();
    await Notifications.cancelScheduledNotificationAsync('recap-quotidien').catch(() => {});
    const s = await getSettings();
    if (!s.recapQuotidien) return { success: true, cancelled: true };
    const [h, m] = String(s.recapHeure || '20:00').split(':').map(Number);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Récap stock du jour',
        body: 'Ouvrez Gestion de Stock pour voir vos mouvements et alertes du jour',
        data: { type: 'recap' },
        sound: true,
      },
      trigger: { channelId: 'recap', hour: h || 20, minute: m || 0, repeats: true },
      identifier: 'recap-quotidien',
    });
    return { success: true };
  } catch {
    return { success: false };
  }
};

export const cancelRecapQuotidien = async () => {
  try {
    await Notifications?.cancelScheduledNotificationAsync('recap-quotidien');
  } catch {}
};

export const sendLocalTest = async (kind = 'simple') => {
  if (!Notifications) return { success: false, message: 'Module notifications non disponible' };
  if (isExpoGo) return { success: false, message: 'Notifications limitées en Expo Go. Utilisez un dev build pour le test complet.' };
  const perm = await requestNotifyPermissions();
  if (!perm.success) return perm;
  if (kind === 'seuil') await notifySeuilBas({ nom: 'Produit démo' }, 2);
  else if (kind === 'rupture') await notifyRupture({ nom: 'Produit démo' });
  else await localNotify('GestionStock', 'Test notification : alertes activées', 'alerts');
  return { success: true };
};

export const registerForPush = async () => {
  const perm = await requestNotifyPermissions();
  if (!perm.success) return perm;
  await initNotifications();
  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  try {
    const token = (await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : {})).data;
    await updateSettings({ pushToken: token });
    await scheduleRecapQuotidien();
    return { success: true, token };
  } catch {
    return { success: false, message: 'Token push indisponible (projet EAS non configuré). Les alertes locales restent actives.' };
  }
};
