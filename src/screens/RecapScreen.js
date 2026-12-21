import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius, shadow } from '../theme/spacing';
import { getRecap } from '../services/store';
import { EmptyState } from '../components/EmptyState';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const PERIODS = [
  { id: 'jour', label: "Jour" },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
];

export const RecapScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatCurrency, textScale } = useSettings();
  const [period, setPeriod] = useState('jour');
  const [recap, setRecap] = useState({ qteAchetee: 0, qteVendue: 0, totalAchats: 0, totalVentes: 0, totalBenefices: 0, nbMouvements: 0, details: [] });

  const load = useCallback(async () => {
    setRecap(await getRecap(period));
  }, [period]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={styles.container}>
      <View style={styles.tabs}>
        {PERIODS.map((p) => (
          <TouchableOpacity
            key={p.id}
            style={[styles.tab, period === p.id && styles.tabActive]}
            onPress={() => setPeriod(p.id)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={p.label}
            accessibilityState={{ selected: period === p.id }}
          >
            <Text style={[styles.tabText, period === p.id && styles.tabTextActive]}>{p.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.periodSub}>Activité sur la période sélectionnée</Text>
      <View style={styles.grid}>
        <View style={styles.card}><Text style={styles.v}>{recap.qteAchetee}</Text><Text style={styles.l}>Qté achetée</Text></View>
        <View style={styles.card}><Text style={styles.v}>{recap.qteVendue}</Text><Text style={styles.l}>Qté vendue</Text></View>
      </View>
      <View style={styles.grid}>
        <View style={styles.card}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.v, { fontSize: 15 * textScale }]}>{formatCurrency(recap.totalAchats)}</Text><Text style={styles.l}>Total achats</Text></View>
        <View style={styles.card}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.v, { fontSize: 15 * textScale }]}>{formatCurrency(recap.totalVentes)}</Text><Text style={styles.l}>Total ventes</Text></View>
      </View>
      <View style={[styles.card, styles.benef]}>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={[styles.v, { color: colors.white }]}>{formatCurrency(recap.totalBenefices)}</Text>
        <Text style={[styles.l, { color: colors.white }]}>Bénéfices · {recap.nbMouvements} mouvements</Text>
      </View>
      <FlatList
        data={recap.details}
        keyExtractor={(i) => i.produitId}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowName} numberOfLines={1}>{item.nom}</Text>
            <Text style={styles.rowStats} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}>+{item.qteAchetee} / -{item.qteVendue} · {formatCurrency(item.benefice)}</Text>
          </View>
        )}
        ListEmptyComponent={<EmptyState icon="📊" title="Aucune activité" message="Aucun achat ni vente sur cette période" />}
        contentContainerStyle={styles.list}
      />
    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background, padding: spacing.md },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  periodSub: { fontSize: 13, color: theme.textMuted, fontWeight: '500', marginBottom: spacing.sm },
  tab: { width: 96, minHeight: 40, justifyContent: 'center', paddingHorizontal: spacing.sm, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, alignItems: 'center' },
  tabActive: { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark },
  tabText: { fontWeight: '700', color: theme.textMuted, fontSize: 13 },
  tabTextActive: { color: theme.white },
  grid: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  card: { flex: 1, minWidth: 0, minHeight: 56, backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs + 2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.cardBorder },
  benef: { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark, marginBottom: spacing.sm },
  v: { fontSize: 19, fontWeight: '800', color: theme.text },
  l: { fontSize: 10, fontWeight: '700', color: theme.textMuted, textTransform: 'uppercase', marginTop: 2, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  rowName: { fontWeight: '700', color: theme.text, flex: 1, minWidth: 0, marginRight: 8 },
  rowStats: { fontSize: 12, color: theme.textMuted, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  list: { paddingBottom: 40 },
});
