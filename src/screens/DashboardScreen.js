import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/tokens';
import { Icon } from '../components/Icon';
import { getDashboardStats, getAlertProducts, getRecentMovements } from '../services/store';
import { useSettings } from '../context/SettingsContext';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const MAX_ALERTS = 5;

export const DashboardScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatDate } = useSettings();
  const [stats, setStats] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [recent, setRecent] = useState([]);

  const load = useCallback(async () => {
    const [s, a, rec] = await Promise.all([
      getDashboardStats(),
      getAlertProducts(),
      getRecentMovements(5),
    ]);
    setStats(s);
    setAlerts(a);
    setRecent(rec);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <LinearGradient
        colors={[colors.primaryDark, colors.ink]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View pointerEvents="none" style={styles.heroOrb} />
        <View style={styles.heroTopRow}>
          <Text style={styles.heroKicker}>UNITÉS EN STOCK</Text>
          {alerts.length > 0 ? (
            <View style={styles.heroAlertBadge}>
              <View style={styles.heroAlertDot} />
              <Text style={styles.heroAlertText}>{alerts.length} alerte{alerts.length > 1 ? 's' : ''}</Text>
            </View>
          ) : (
            <View style={styles.heroOkBadge}>
              <Icon name="tick-circle" style="linear" size={14} color={colors.onPrimaryDark} />
              <Text style={styles.heroOkText}>Tout va bien</Text>
            </View>
          )}
        </View>
        <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{stats ? stats.stockRestant : '—'}</Text>
        <Text style={styles.heroSub}>
          {stats ? `${stats.nbProduits} modèle${stats.nbProduits > 1 ? 's' : ''} suivi${stats.nbProduits > 1 ? 's' : ''}` : 'Chargement du stock…'}
        </Text>
        <View style={styles.heroRule} />
        <Text style={styles.heroNote}>{stats ? `${stats.totalVendu} sorties enregistrées` : '\u00A0'}</Text>
      </LinearGradient>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>À réassortir</Text>
        {alerts.length > 0 ? (
          <View style={styles.alertHeaderActions}>
          <View style={styles.alertPill}><Text style={styles.alertPillText}>{alerts.length}</Text></View>
          <TouchableOpacity onPress={() => navigation.navigate('Alerts')} style={styles.linkButton} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={`Voir les ${alerts.length} alertes de stock`}>
            <Text style={styles.linkText}>Tout voir</Text>
            <Icon name="arrow-right" style="linear" size={14} color={colors.primary} />
          </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {stats && stats.nbProduits === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Aucun produit pour le moment</Text>
          <Text style={styles.emptyText}>Ouvrez l’onglet Stock pour ajouter votre premier produit.</Text>
          <TouchableOpacity style={styles.emptyButton} onPress={() => navigation.navigate('Stock')} activeOpacity={0.85} accessibilityRole="button" accessibilityLabel="Ouvrir le stock">
            <Text style={styles.emptyButtonText}>Ouvrir le stock</Text>
          </TouchableOpacity>
        </View>
      ) : alerts.length === 0 ? (
        <View style={styles.okCard}>
          <Icon name="tick-circle" style="linear" size={22} color={colors.primary} />
          <Text style={styles.okText}>Tout est au-dessus des seuils</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {alerts.slice(0, MAX_ALERTS).map((p, index) => (
            <TouchableOpacity
              key={p.id}
              style={[styles.alertRow, index > 0 && styles.separator]}
              onPress={() => navigation.navigate('ProductDetail', { productId: p.id })}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${p.marque ? `${p.marque} ` : ''}${p.nom}, stock ${p.stock}, seuil ${p.stockMin}`}
            >
              <View style={styles.alertIcon}>
                <Icon name="box" style="linear" size={20} color={colors.danger} />
              </View>
              <View style={styles.alertText}>
                <Text style={styles.alertName} numberOfLines={1}>
                  {p.marque ? `${p.marque} ` : ''}{p.nom}
                </Text>
                <Text style={styles.alertMeta} numberOfLines={1}>
                  Réf {p.reference} · seuil {p.stockMin}
                </Text>
              </View>
              <View style={styles.stockPill}><Text style={styles.stockPillText}>{p.stock}</Text></View>
              <Icon name="arrow-right" style="linear" size={18} color={colors.textLight} />
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Derniers mouvements</Text>
        <TouchableOpacity style={styles.linkButton} onPress={() => navigation.navigate('Mouvements')} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel="Voir tous les mouvements">
          <Text style={styles.linkText}>Voir tout</Text>
        </TouchableOpacity>
      </View>

      {recent.length === 0 ? (
        <View style={styles.emptyCardSmall}>
          <Text style={styles.emptyTextSmall}>Aucun mouvement pour le moment. Enregistre une vente ou une entrée pour lancer ton suivi.</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {recent.map((m, index) => {
            const isEntry = m.type === 'entree';
            const isExit = m.type === 'sortie';
            const qty = Math.abs(Number(m.quantite) || 0);
            const productName = m.product
              ? `${m.product.marque ? `${m.product.marque} ` : ''}${m.product.nom}`
              : 'Produit supprimé';
            return (
              <TouchableOpacity
              key={m.id}
              style={[styles.recentRow, index > 0 && styles.separator]}
              onPress={() => m.product && navigation.navigate('ProductDetail', { productId: m.product.id })}
              disabled={!m.product}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{ disabled: !m.product }}
              accessibilityLabel={`${productName}, ${formatDate(m.date)}, ${isEntry ? 'entrée' : isExit ? 'sortie' : 'ajustement'} : ${isEntry ? '+' : isExit ? '−' : 'Δ'} ${qty}`}
            >
                <View style={[styles.recentIcon, isEntry ? styles.recentIconEntry : isExit ? styles.recentIconExit : styles.recentIconAdjust]}>
                  <Icon
                    name={isEntry ? 'arrow-down' : isExit ? 'arrow-up' : 'swap-horizontal'}
                    style="linear"
                    size={18}
                    color={isEntry ? colors.primary : isExit ? colors.danger : colors.textMuted}
                  />
                </View>
                <View style={styles.recentContent}>
                  <Text style={styles.recentName} numberOfLines={1}>{productName}</Text>
                  <Text style={styles.recentMeta}>{formatDate(m.date)}</Text>
                </View>
                <Text style={[styles.recentQty, { color: isEntry ? colors.primary : isExit ? colors.danger : colors.textMuted }]}>
                  {isEntry ? '+' : isExit ? '−' : 'Δ'}{qty}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
      </ScrollView>
    </>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingTop: spacing.sm, paddingBottom: 120 },
  hero: { borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1, borderColor: theme.onPrimaryDarkRule, overflow: 'hidden' },
  heroOrb: { position: 'absolute', width: 180, height: 180, borderRadius: 90, right: -76, top: -104, backgroundColor: 'rgba(255,255,255,0.08)' },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroKicker: { ...typography.eyebrow, color: theme.onPrimaryDarkMuted, letterSpacing: 1, flexShrink: 1, marginRight: spacing.sm },
  heroAlertBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.12)' },
  heroAlertDot: { width: 7, height: 7, borderRadius: radius.pill, backgroundColor: '#FFB4A8', marginRight: 6 },
  heroAlertText: { ...typography.caption, color: theme.onPrimaryDark, fontWeight: '700' },
  heroOkBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.12)' },
  heroOkText: { ...typography.caption, color: theme.onPrimaryDark, fontWeight: '700', marginLeft: 5 },
  heroValue: { ...typography.displayXL, color: theme.onPrimaryDark, marginTop: 2 },
  heroSub: { ...typography.small, color: theme.onPrimaryDarkSub, marginTop: 4, fontWeight: '500' },
  heroRule: { height: 1, backgroundColor: theme.onPrimaryDarkRule, marginVertical: spacing.md },
  heroNote: { ...typography.small, color: theme.onPrimaryDark, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.sm },
  sectionTitle: { ...typography.titleSm, color: theme.text, letterSpacing: -0.2 },
  alertPill: { backgroundColor: theme.dangerSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  alertPillText: { color: theme.danger, fontSize: 12, fontWeight: '800' },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, paddingVertical: spacing.xs, overflow: 'hidden' },
  separator: { borderTopWidth: 1, borderTopColor: theme.borderLight },
  alertRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  alertIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: theme.dangerSoft, justifyContent: 'center', alignItems: 'center', marginRight: spacing.sm },
  alertText: { flex: 1, marginRight: spacing.sm },
  alertName: { fontSize: 14, fontWeight: '700', color: theme.text },
  alertMeta: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  stockPill: { backgroundColor: theme.dangerSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, minWidth: 34, alignItems: 'center', marginRight: spacing.sm },
  stockPillText: { color: theme.danger, fontSize: 13, fontWeight: '900' },
  okCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.primarySoft, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: theme.primarySoft },
  okText: { fontSize: 13, fontWeight: '700', color: theme.primaryDark, marginLeft: spacing.sm },
  emptyCard: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, padding: spacing.lg, alignItems: 'center' },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: theme.text, textAlign: 'center' },
  emptyText: { fontSize: 13, color: theme.textMuted, fontWeight: '500', textAlign: 'center', marginTop: spacing.xs, lineHeight: 19 },
  emptyButton: { marginTop: spacing.md, backgroundColor: theme.primaryDark, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 4, borderRadius: radius.md },
  emptyButtonText: { color: theme.white, fontSize: 14, fontWeight: '700' },
  alertHeaderActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  linkButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: 6, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: theme.primarySoft },
  linkText: { ...typography.caption, fontWeight: '800', color: theme.primary },
  emptyCardSmall: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, padding: spacing.md },
  emptyTextSmall: { ...typography.caption, color: theme.textMuted, fontWeight: '500', lineHeight: 18 },
  recentRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2 },
  recentIcon: { width: 34, height: 34, borderRadius: radius.sm, justifyContent: 'center', alignItems: 'center', marginRight: spacing.sm },
  recentIconEntry: { backgroundColor: theme.primarySoft },
  recentIconExit: { backgroundColor: theme.dangerSoft },
  recentIconAdjust: { backgroundColor: theme.background },
  recentContent: { flex: 1, marginRight: spacing.sm },
  recentName: { ...typography.body, fontWeight: '700', color: theme.text },
  recentMeta: { ...typography.caption, color: theme.textMuted, fontWeight: '500' },
  recentQty: { ...typography.body, fontWeight: '900' },
});
