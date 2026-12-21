import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { MovementItem } from '../components/MovementItem';
import { EmptyState } from '../components/EmptyState';
import { getProductById, getStockForProduct, getMovementsForProduct } from '../services/store';
import { useSettings } from '../context/SettingsContext';
import { Icon } from '../components/Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const ProductDetailScreen = ({ route, navigation }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatCurrency, settings } = useSettings();
  const productId = route?.params?.productId;
  const [product, setProduct] = useState(null);
  const [stock, setStock] = useState(0);
  const [movements, setMovements] = useState([]);

  const loadData = async () => {
    if (!productId) { navigation.goBack(); return; }
    const p = await getProductById(productId);
    if (!p) { navigation.goBack(); return; }
    setProduct(p);
    setStock(await getStockForProduct(productId));
    setMovements(await getMovementsForProduct(productId));
  };

  useFocusEffect(useCallback(() => { loadData(); }, [productId]));

  if (!product) return null;
  const isLowStock = stock <= product.stockMin;
  const ratio = product.stockMin > 0 ? Math.min(stock / (product.stockMin * 2), 1) : 1;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={[styles.headerIcon, isLowStock ? styles.iconWarn : styles.iconOk]}><Icon name="box" style="linear" size={24} color={isLowStock ? colors.danger : colors.primary} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            {product.marque ? <Text style={styles.brand}>{product.marque}</Text> : null}
            <Text style={styles.productName}>{product.nom}</Text>
            <Text style={styles.reference}>Réf {product.reference}{product.categorie ? `, ${product.categorie}` : ''}</Text>
            {!!product.caracteristiques && <Text style={styles.reference}>{product.caracteristiques}</Text>}
          </View>
          {isLowStock && <View style={styles.lowBadge}><Text style={styles.lowBadgeText}>Stock bas</Text></View>}
        </View>

        <View style={styles.stockCard}>
          <View style={styles.stockTop}>
            <View>
              <Text style={styles.stockLabel}>Stock actuel</Text>
              <View style={styles.stockRow}>
                <Text style={[styles.stockValue, isLowStock && styles.stockLow]}>{stock}</Text>
                <Text style={styles.stockMin}>sur {product.stockMin} min ({settings.uniteDefaut || 'pièce'})</Text>
              </View>
            </View>
            <View style={[styles.circle, isLowStock ? styles.circleWarn : styles.circleOk]}>
              <Text style={[styles.circleText, isLowStock ? { color: colors.danger } : { color: colors.primary }]}>{Math.round(ratio * 100)}%</Text>
            </View>
          </View>
          <View style={styles.track}><View style={[styles.fill, { width: `${Math.max(ratio * 100, 6)}%`, backgroundColor: isLowStock ? colors.danger : colors.primary }]} /></View>
          <Text style={[styles.statusText, isLowStock && styles.statusTextLow]}>
            {isLowStock ? 'Sous le seuil de réassort' : 'Stock suffisant'} · seuil {product.stockMin} {settings.uniteDefaut || 'pièce'}
          </Text>
          <Text style={styles.priceRow}>Achat {formatCurrency(product.prixAchat ?? product.prix)}   Vente {formatCurrency(product.prixVente ?? product.prix)}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Historique</Text>
          <Text style={styles.sectionCount}>{movements.length} mouvements</Text>
        </View>

        {movements.length === 0 ? (
          <View style={styles.emptyWrap}><EmptyState icon="📋" title="Aucun mouvement" message="Ouvrez Mouvements pour enregistrer la première entrée, sortie ou correction." /></View>
        ) : (
          movements.map((m) => <MovementItem key={m.id} movement={m} productName={product.nom} />)
        )}
      </ScrollView>

    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  scroll: { padding: spacing.md, paddingBottom: spacing.xl },
  headerCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: theme.cardBorder, marginBottom: spacing.md },
  headerIcon: { width: 44, height: 44, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  iconOk: { backgroundColor: theme.primarySoft },
  iconWarn: { backgroundColor: theme.warningSoft },
  brand: { fontSize: 12, fontWeight: '700', color: theme.secondary, letterSpacing: 0.1 },
  productName: { fontSize: 17, fontWeight: '800', color: theme.text, letterSpacing: -0.3, marginTop: 1 },
  reference: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 2 },
  lowBadge: { backgroundColor: theme.dangerSoft, paddingHorizontal: 8, paddingVertical: 5, borderRadius: radius.pill, marginLeft: spacing.sm },
  lowBadgeText: { color: theme.danger, fontSize: 11, fontWeight: '800' },
  stockCard: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: theme.cardBorder, marginBottom: spacing.md },
  stockTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stockLabel: { fontSize: 13, fontWeight: '600', color: theme.textSecondary },
  stockRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 4 },
  stockValue: { fontSize: 36, fontWeight: '900', color: theme.text, letterSpacing: -1 },
  stockLow: { color: theme.danger },
  stockMin: { fontSize: 13, color: theme.textMuted, fontWeight: '500', marginLeft: 6 },
  circle: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', borderWidth: 3 },
  circleOk: { backgroundColor: theme.primarySoft, borderColor: theme.primarySoft },
  circleWarn: { backgroundColor: theme.dangerSoft, borderColor: theme.dangerSoft },
  circleText: { fontSize: 13, fontWeight: '900' },
  track: { height: 4, backgroundColor: theme.borderLight, borderRadius: 2, overflow: 'hidden', marginTop: spacing.md },
  fill: { height: '100%', borderRadius: 2 },
  priceRow: { fontSize: 13, color: theme.textSecondary, fontWeight: '600', marginTop: spacing.sm },
  statusText: { fontSize: 12, color: theme.textMuted, fontWeight: '600', marginTop: spacing.xs },
  statusTextLow: { color: theme.danger, fontWeight: '700' },
  priceStrong: { color: theme.text, fontWeight: '800' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: theme.text, letterSpacing: -0.2 },
  sectionCount: { fontSize: 12, fontWeight: '700', color: theme.textMuted, backgroundColor: theme.surface, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1, borderColor: theme.cardBorder },
  emptyWrap: { backgroundColor: theme.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: theme.cardBorder, overflow: 'hidden' },
});
