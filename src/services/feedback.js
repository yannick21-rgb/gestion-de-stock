import { Platform, Vibration } from 'react-native';
import { getSettings } from './settings';

export const playScanFeedback = async () => {
  try {
    const s = await getSettings();
    if (!s.scanVibration && !s.scanSon) return;
    if (Platform.OS === 'android') {
      Vibration.vibrate(s.scanVibration ? 40 : 20);
    } else {
      Vibration.vibrate();
    }
  } catch {
    Vibration.vibrate();
  }
};
