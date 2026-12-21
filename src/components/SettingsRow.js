import React from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';
import { spacing, radius } from '../theme/spacing';
import { Icon } from './Icon';

const ICON_MAP = {
  'warning-outline': 'shield-warning',
  'alert-circle-outline': 'notification',
  'calendar-outline': 'calendar',
  'camera-outline': 'camera',
  'volume-high-outline': 'volume-high',
  'vibrate-outline': 'phone-vibrate',
  'checkmark-circle-outline': 'tick-circle',
  'trash-outline': 'trash',
  'chevron-forward': 'arrow-right',
  'ellipse-outline': 'checkbox-empty',
};

const RowIcon = ({ icon, color }) => <Icon name={ICON_MAP[icon] || icon} style="linear" size={20} color={color} />;

export const SettingsRow = ({ icon, title, subtitle, onPress, badge, danger = false }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityHint="Ouvre ce réglage"
      android_ripple={{ color: colors.primarySoft }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.iconBox, danger && styles.iconDanger]}>
        <RowIcon icon={icon} color={danger ? colors.danger : colors.primary} />
      </View>
      <View style={styles.texts}>
        <Text style={[styles.title, danger && styles.titleDanger]}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {badge ? <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View> : null}
      <Icon name="arrow-right" style="linear" size={18} color={colors.textLight} />
    </Pressable>
  );
};

export const SettingsSwitch = ({ icon, title, subtitle, value, onValueChange, disabled = false }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <View style={styles.iconBox}>
        <RowIcon icon={icon} color={disabled ? colors.textLight : colors.primary} />
      </View>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      <Switch value={value} onValueChange={disabled ? undefined : onValueChange} disabled={disabled} trackColor={{ false: colors.border, true: colors.primaryLight }} thumbColor={value ? colors.primary : colors.surface} />
    </View>
  );
};

export const SettingsGroup = ({ label, children }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.group}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.card}>{children}</View>
    </View>
  );
};

const createStyles = (theme) => ({
  group: { marginBottom: spacing.sm },
  label: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.1,
    color: theme.textSecondary,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: theme.cardBorder,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.borderLight,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.5 },
  iconBox: {
    width: 32,
    height: 32,
    flexShrink: 0,
    marginRight: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: theme.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDanger: { backgroundColor: theme.dangerSoft },
  texts: { flex: 1, minWidth: 0 },
  title: { fontSize: 15, fontWeight: '700', color: theme.text },
  titleDanger: { color: theme.danger },
  subtitle: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  badge: {
    backgroundColor: theme.dangerSoft,
    borderRadius: radius.pill,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  badgeText: { color: theme.danger, fontSize: 11, fontWeight: '800' },
});
