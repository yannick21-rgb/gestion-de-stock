import React, { useState, useCallback } from 'react';
import { View, FlatList, Text, StyleSheet, Pressable } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { EmptyState } from '../components/EmptyState';
import { Icon } from '../components/Icon';
import { getAlertProducts } from '../services/store';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const AlertsScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const navigation = useNavigation();
  const [alerts, setAlerts] = useState([]);
  const loadAlerts = async () => setAlerts(await getAlertProducts());
  useFocusEffect(useCallback(() => { loadAlerts(); }, []));

  return (
    <View style={styles.container}>
      {alerts.length > 0 ? (
        <View style={styles.banner}>
          <View style={styles.bannerIcon}><Text style={styles.bannerIconText}>!</Text></View>
          <View style={{ flex: 1, minWidth: 0, marginHorizontal: spacing.sm }}>
            <Text style={styles.bannerTitle}>{alerts.length} produit{alerts.length > 1 ? 's' : ''} en alerte</Text>
            <Text style={styles.bannerSub}>Stock inférieur ou égal au seuil minimum</Text>
          </View>
          <Pressable onPress={() => navigation.getParent()?.navigate('Settings', { screen: 'AlertSettings' })} style={styles.bannerBtn} accessibilityRole="button" accessibilityLabel="Configurer les alertes de stock">
            <Text style={styles.bannerBtnText}>Gérer</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={alerts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const missing = Math.max(item.stockMin - item.stock, 0);
          return (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIcon}><Icon name="shield-warning" style="linear" size={20} color={colors.danger} /></View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={styles.productName} numberOfLines={1}>{item.nom}</Text>
                  <Text style={styles.reference}>Réf {item.reference}{item.categorie ? `, ${item.categorie}` : ''}</Text>
                </View>
                <View style={styles.missingPill}><Text style={styles.missingText}>-{missing}</Text></View>
              </View>
              <View style={styles.stockRow}>
                <View style={styles.stockBox}>
                  <Text style={styles.stockLabel}>Actuel</Text>
                  <Text style={styles.stockValue}>{item.stock}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.stockBox}>
                  <Text style={styles.stockLabel}>Seuil</Text>
                  <Text style={styles.stockMin}>{item.stockMin}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.stockBox}>
                  <Text style={styles.stockLabel}>Manquant</Text>
                  <Text style={styles.stockMissing}>{missing}</Text>
                </View>
              </View>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${item.stockMin > 0 ? Math.min((item.stock / item.stockMin) * 100, 100) : 0}%` }]} /></View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View>
            <EmptyState icon="checkmark-circle-outline" title="Aucune alerte" message="Tout votre stock est au-dessus des seuils — parfait !" />
            <Pressable onPress={() => navigation.getParent()?.navigate('Settings', { screen: 'AlertSettings' })} style={styles.emptyBtn} accessibilityRole="button" accessibilityLabel="Configurer les alertes de stock">
              <Icon name="settings" style="linear" size={16} color={colors.primary} />
              <Text style={styles.emptyBtnText}>Gérer les alertes</Text>
            </Pressable>
          </View>
        }
        contentContainerStyle={alerts.length === 0 ? styles.emptyList : styles.list}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.white, borderBottomWidth: 1, borderBottomColor: theme.cardBorder, padding: spacing.md,  },
  bannerIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: theme.warningSoft, justifyContent: 'center', alignItems: 'center' },
  bannerIconText: { color: theme.warning, fontWeight: '900', fontSize: 16 },
  bannerTitle: { fontSize: 14, fontWeight: '800', color: theme.text, letterSpacing: -0.2 },
  bannerSub: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  bannerBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: theme.primarySoft, borderWidth: 1, borderColor: theme.primaryLight },
  bannerBtnText: { color: theme.primary, fontWeight: '800', fontSize: 12 },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xl },
  emptyList: { flexGrow: 1 },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder, borderLeftWidth: 3, borderLeftColor: theme.warning },
  cardHeader: { flexDirection: 'row', alignItems: 'center',  marginBottom: spacing.md },
  cardIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: theme.warningSoft, justifyContent: 'center', alignItems: 'center' },
  productName: { fontSize: 15, fontWeight: '800', color: theme.text, letterSpacing: -0.2 },
  reference: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  missingPill: { backgroundColor: theme.dangerSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill },
  missingText: { color: theme.danger, fontWeight: '800', fontSize: 13 },
  stockRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.background, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: theme.borderLight },
  stockBox: { flex: 1, alignItems: 'center' },
  stockLabel: { fontSize: 12, color: theme.textSecondary, fontWeight: '600' },
  stockValue: { fontSize: 18, fontWeight: '900', color: theme.danger, marginTop: 2 },
  stockMin: { fontSize: 18, fontWeight: '800', color: theme.text, marginTop: 2 },
  stockMissing: { fontSize: 18, fontWeight: '800', color: theme.warning, marginTop: 2 },
  divider: { width: 1, height: 28, backgroundColor: theme.borderLight },
  progressTrack: { height: 4, backgroundColor: theme.borderLight, borderRadius: 2, overflow: 'hidden', marginTop: spacing.sm },
  progressFill: { height: '100%', backgroundColor: theme.danger, borderRadius: 2 },
  emptyBtn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, marginTop: spacing.md, marginHorizontal: spacing.md, borderRadius: radius.lg, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cardBorder },
  emptyBtnText: { color: theme.primary, fontWeight: '700' },
});
