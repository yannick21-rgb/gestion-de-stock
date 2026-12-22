import React, { useState, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../../theme/spacing';
import { Button } from '../../components/Button';
import { resetData, getStockForAllProducts, getAllMovements, getAllOrders } from '../../services/store';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';

const notify = (title, message) => {
  if (Platform.OS === 'web' && typeof globalThis.alert === 'function') {
    globalThis.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
};

const confirmAction = (title, message, confirmLabel, onConfirm) => {
  if (Platform.OS === 'web' && typeof globalThis.confirm === 'function') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
};

export const DataSyncScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatDate, settings, refresh } = useSettings();
  const { isGerant } = useAuth();
  const [counts, setCounts] = useState({ products: 0, movements: 0, orders: 0 });

  const load = useCallback(async () => {
    const [p, m, o] = await Promise.all([getStockForAllProducts(), getAllMovements(), getAllOrders()]);
    setCounts({ products: p.length, movements: m.length, orders: o.length });
    await refresh();
  }, [refresh]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleReset = () => {
    if (!isGerant) return;
    confirmAction(
      'Réinitialiser les données',
      'Tous les produits, mouvements et commandes de la base partagée seront définitivement supprimés pour toute l’équipe. Continuer ?',
      'Réinitialiser',
      async () => {
        try {
          await resetData();
          await load();
          notify('Terminé', 'Les données ont été réinitialisées.');
        } catch (error) {
          notify('Suppression impossible', error?.message || 'Réessayez.');
        }
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Base partagée (Supabase)</Text>
        <Text style={styles.stat}>{counts.products} produits, {counts.movements} mouvements, {counts.orders} commandes</Text>
        <Text style={styles.cardSub}>Dernier export : {settings.lastBackup ? formatDate(settings.lastBackup) : 'jamais'}</Text>
        <Text style={styles.cardSub}>Les produits, mouvements et commandes sont synchronisés avec la base en ligne de la boutique (connexion requise).</Text>
      </View>
      {isGerant ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Zone dangereuse</Text>
          <Text style={styles.cardSub}>Supprime tous les produits, mouvements et commandes de la base partagée pour toute l'équipe</Text>
          <Button title="Réinitialiser les données" variant="outline" onPress={handleReset} />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Réinitialisation</Text>
          <Text style={styles.cardSub}>La réinitialisation des données partagées est réservée au gérant.</Text>
        </View>
      )}
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  cardSub: { fontSize: 12, color: theme.textMuted, marginTop: 4 },
  stat: { fontSize: 14, fontWeight: '700', color: theme.text, marginTop: spacing.sm },
});
