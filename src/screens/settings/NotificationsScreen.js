import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert } from 'react-native';
import { spacing, radius } from '../../theme/spacing';
import { useSettings } from '../../context/SettingsContext';
import { SettingsGroup, SettingsSwitch } from '../../components/SettingsRow';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { isPushAvailable, registerForPush, sendLocalTest, scheduleRecapQuotidien } from '../../services/push';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const NotificationsScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update, refresh, ready } = useSettings();
  const [loading, setLoading] = useState(false);

  const patch = async (p) => {
    const next = await update(p);
    if (p.recapQuotidien !== undefined || p.recapHeure !== undefined) {
      await scheduleRecapQuotidien();
    }
    return next;
  };

  const handleRegister = async () => {
    setLoading(true);
    const res = await registerForPush();
    setLoading(false);
    if (res.success) {
      await refresh();
      Alert.alert('Notifications activées', 'Token push enregistré sur cet appareil.');
    } else {
      Alert.alert('Notifications', res.message);
    }
  };

  const handleTest = async (kind) => {
    const res = await sendLocalTest(kind);
    if (!res.success) Alert.alert('Notifications', res.message);
  };

  if (!ready) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SettingsGroup label="Alertes push">
        <SettingsSwitch icon="warning-outline" title="Stock bas (seuil)" subtitle="Quand le stock atteint le seuil minimum" value={settings.notifSeuilBas !== false} onValueChange={(v) => patch({ notifSeuilBas: v })} />
        <SettingsSwitch icon="alert-circle-outline" title="Rupture de stock" subtitle="Quand le stock tombe à zéro" value={settings.notifRupture !== false} onValueChange={(v) => patch({ notifRupture: v })} />
        <SettingsSwitch icon="calendar-outline" title="Récap quotidien" subtitle="Résumé des mouvements chaque soir" value={!!settings.recapQuotidien} onValueChange={(v) => patch({ recapQuotidien: v })} />
      </SettingsGroup>
      {settings.recapQuotidien ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Heure du récap</Text>
          <Text style={styles.cardSub}>Format HH:MM, ex. 20:00</Text>
          <Input value={String(settings.recapHeure || '20:00')} onChangeText={(v) => patch({ recapHeure: v })} placeholder="20:00" />
        </View>
      ) : null}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Appareil</Text>
        <Text style={styles.cardSub}>{settings.pushToken ? `Token enregistré : ${settings.pushToken.slice(0, 22)}…` : 'Aucun token push enregistré'}</Text>
        <Button title="Activer les notifications push" variant="primary" loading={loading} onPress={handleRegister} />
        <View style={styles.gap} />
        <Button title="Test simple" variant="ghost" onPress={() => handleTest('simple')} />
        <View style={styles.gap} />
        <Button title="Test stock bas" variant="ghost" onPress={() => handleTest('seuil')} />
        <View style={styles.gap} />
        <Button title="Test rupture" variant="ghost" onPress={() => handleTest('rupture')} />
        {!isPushAvailable() ? <Text style={styles.warn}>Expo Go : notifs limitées. Utilisez un dev build (npx expo run:android).</Text> : null}
      </View>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, paddingTop: spacing.sm },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  cardSub: { fontSize: 12, color: theme.textMuted, marginTop: 2, marginBottom: spacing.md },
  warn: { fontSize: 12, color: theme.warning, fontWeight: '600', marginTop: spacing.sm },
});
