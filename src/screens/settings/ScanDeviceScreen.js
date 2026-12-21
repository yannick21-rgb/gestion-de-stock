import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '../../theme/spacing';
import { useSettings } from '../../context/SettingsContext';
import { SettingsGroup, SettingsSwitch } from '../../components/SettingsRow';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const ScanDeviceScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update, ready } = useSettings();

  const patch = async (p) => { await update(p); };

  if (!ready) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SettingsGroup label="Retours scan">
        <SettingsSwitch icon="volume-high-outline" title="Son au scan" subtitle="Bip sonore après chaque validation" value={settings.scanSon} onValueChange={(v) => patch({ scanSon: v })} />
        <SettingsSwitch icon="vibrate-outline" title="Vibration" subtitle="Vibrer après chaque validation" value={settings.scanVibration} onValueChange={(v) => patch({ scanVibration: v })} />
      </SettingsGroup>
      <SettingsGroup label="Appareil">
        <SettingsSwitch icon="camera-outline" title="Caméra par défaut" subtitle="Bientôt disponible" value={false} disabled />
      </SettingsGroup>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
});
