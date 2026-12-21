import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/tokens';
import { useSettings } from '../context/SettingsContext';
import { Icon } from './Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const ProductCardComponent = ({ product, onPress, noMargin }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatCurrency, settings, textScale } = useSettings();
  const unite = settings.uniteDefaut || 'pièce';
  const isLowStock = product.stock <= product.stockMin;
  const stockRatio = product.stockMin > 0 ? Math.min(product.stock / (product.stockMin * 2), 1) : 1;
  const trancheColor = isLowStock ? colors.danger : colors.primary;
  const accessibilityLabel = [
    product.marque ? `${product.marque} ` : '',
    product.nom,
    `Réf ${product.reference}`,
    `Stock ${product.stock}, seuil minimum ${product.stockMin}`,
    isLowStock ? 'Stock bas' : 'Stock suffisant',
  ].join(', ');

  return (
    <View style={[styles.card, noMargin && styles.cardNoMargin]}>
      <TouchableOpacity
        style={styles.body}
        onPress={onPress}
        activeOpacity={0.88}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Ouvre les détails du produit"
      >
        <View style={styles.topRow}>
          <View style={[styles.iconBox, isLowStock ? styles.iconWarning : styles.iconPrimary]}>
            <Icon name="box" style="linear" size={22} color={isLowStock ? colors.danger : colors.primary} />
          </View>
          <View style={styles.titleCol}>
            {product.marque ? <Text style={styles.brand} numberOfLines={1}>{product.marque}</Text> : null}
            <Text style={styles.name} numberOfLines={1}>{product.nom}</Text>
            <Text style={styles.reference} numberOfLines={1}>
              Réf {product.reference}{product.caracteristiques ? `, ${product.caracteristiques}` : ''}
            </Text>
          </View>
          {isLowStock && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Stock bas</Text>
            </View>
          )}
        </View>

        <View style={styles.footer}>
          <View style={styles.priceCol}>
            <Text style={styles.priceLabel}>Prix de vente</Text>
            <Text style={[styles.price, { fontSize: 15 * textScale }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{formatCurrency(product.prixVente ?? product.prix)}</Text>
          </View>
          <View style={styles.stockCol}>
            <Text style={styles.stockLabel}>Stock · {unite}</Text>
            <View style={styles.stockRow}>
              <Text style={[styles.stock, isLowStock && styles.stockLow]}>{product.stock}</Text>
              <Text style={styles.stockMin}>/ {product.stockMin}</Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.max(stockRatio * 100, 6)}%`, backgroundColor: trancheColor }]} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

export const ProductCard = React.memo(ProductCardComponent);

const createStyles = (theme) => ({
  card: {
    backgroundColor: theme.surface,
    borderRadius: radius.lg,
    marginBottom: spacing.sm + 2,
    borderWidth: 1,
    borderColor: theme.cardBorder,
    overflow: 'hidden',
    shadowColor: theme.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  cardNoMargin: { marginBottom: 0, flex: 1, minWidth: 0 },
  body: {
    flex: 1,
    minWidth: 0,
    padding: spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm + 2,
  },
  iconPrimary: {
    backgroundColor: theme.primarySoft,
  },
  iconWarning: {
    backgroundColor: theme.warningSoft,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
  },
  brand: {
    ...typography.caption,
    fontWeight: '800',
    color: theme.primary,
    letterSpacing: 0.45,
    textTransform: 'uppercase',
  },
  name: {
    ...typography.subtitle,
    fontWeight: '800',
    color: theme.text,
    letterSpacing: -0.3,
    marginTop: 1,
  },
  reference: {
    ...typography.caption,
    color: theme.textMuted,
    marginTop: 3,
    fontWeight: '500',
  },
  badge: {
    backgroundColor: theme.dangerSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginLeft: spacing.sm,
    alignSelf: 'flex-start',
  },
  badgeText: {
    ...typography.tiny,
    fontWeight: '700',
    color: theme.danger,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: spacing.md,
    paddingTop: spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: theme.borderLight,
  },
  priceLabel: {
    ...typography.caption,
    fontWeight: '600',
    color: theme.textMuted,
  },
  price: {
    ...typography.titleSm,
    color: theme.primary,
    marginTop: 2,
  },
  priceCol: { flex: 1, minWidth: 0, marginRight: spacing.sm },
  stockCol: {
    alignItems: 'flex-end',
    minWidth: 104,
    flexShrink: 0,
  },
  stockLabel: { ...typography.tiny, color: theme.textMuted, textTransform: 'uppercase', letterSpacing: 0.25, marginBottom: 1 },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  stock: {
    ...typography.stat,
    fontWeight: '800',
    color: theme.text,
    letterSpacing: -0.5,
  },
  stockLow: {
    color: theme.danger,
  },
  stockMin: {
    ...typography.caption,
    color: theme.textMuted,
    fontWeight: '700',
    marginLeft: 3,
  },
  progressTrack: {
    width: 104,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.borderLight,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
