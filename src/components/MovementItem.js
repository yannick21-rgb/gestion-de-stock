import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/tokens';
import { useSettings } from '../context/SettingsContext';
import { Icon } from './Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const MovementItem = React.memo(({ movement, productName, onDelete }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatCurrency, formatDate } = useSettings();
  const type = movement.type;
  const isEntry = type === 'entree';
  const isExit = type === 'sortie';
  const isAdjust = type === 'ajustement';
  const qty = Number(movement.quantite) || 0;
  const sign = isEntry ? '+' : isExit ? '-' : (qty < 0 ? 'Δ ' : 'Δ +');
  const displayQty = Math.abs(qty);

  return (
    <View style={styles.container}>
      <View style={[styles.icon, isEntry && styles.iconEntry, isExit && styles.iconExit, isAdjust && styles.iconAdjust]}>
        <Icon
          name={isEntry ? 'arrow-down' : isExit ? 'arrow-up' : 'swap-horizontal'}
          style="linear"
          size={20}
          color={isEntry ? colors.primary : isExit ? colors.danger : colors.textMuted}
        />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.productName} numberOfLines={1}>{productName}</Text>
          <View style={[styles.pill, isEntry && styles.pillEntry, isExit && styles.pillExit, isAdjust && styles.pillAdjust]}>
            <Text style={[styles.quantity, { color: isEntry ? colors.primary : isExit ? colors.danger : colors.textMuted }]}>
              {sign}{displayQty}
            </Text>
          </View>
        </View>
        <Text style={styles.date}>
          {formatDate(movement.date)}
          {!isAdjust && movement.prixUnitaire != null ? `, ${formatCurrency(movement.prixUnitaire)} x ${displayQty}` : ''}
        </Text>
        {movement.note ? <Text style={styles.note}>{movement.note}</Text> : null}
      </View>
      {onDelete ? (
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={onDelete}
          hitSlop={10}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel={`Supprimer le mouvement de ${productName}`}
        >
          <Icon name="trash" style="linear" size={18} color={colors.danger} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
});

const createStyles = (theme) => ({
  container: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  icon: { width: 40, height: 40, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md, backgroundColor: theme.background },
  iconEntry: { backgroundColor: theme.primarySoft },
  iconExit: { backgroundColor: theme.dangerSoft },
  iconAdjust: { backgroundColor: theme.background },
  content: { flex: 1, minWidth: 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  productName: { ...typography.body, fontWeight: '700', color: theme.text, flex: 1, minWidth: 0, marginRight: spacing.sm },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  pillEntry: { backgroundColor: theme.primarySoft },
  pillExit: { backgroundColor: theme.dangerSoft },
  pillAdjust: { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border },
  quantity: { ...typography.body, fontWeight: '800' },
  date: { ...typography.caption, color: theme.textMuted, fontWeight: '500', marginTop: 2 },
  note: { ...typography.small, color: theme.textSecondary, marginTop: 6, backgroundColor: theme.background, paddingHorizontal: 8, paddingVertical: 6, borderRadius: radius.sm, overflow: 'hidden' },
  deleteBtn: { minWidth: 44, minHeight: 44, padding: 8, marginLeft: spacing.sm, justifyContent: 'center', alignItems: 'center' },
});
