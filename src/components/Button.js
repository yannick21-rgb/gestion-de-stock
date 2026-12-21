import React from 'react';
import { Text, ActivityIndicator, View } from 'react-native';
import Touchable from './Touchable';
import { spacing, radius } from '../theme/spacing';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';

export const Button = ({ title, onPress, variant = 'primary', loading = false, disabled = false, size = 'md', icon, iconPosition = 'start', accessibilityHint }) => {
  const isPrimary = variant === 'primary';
  const isDanger = variant === 'danger';
  const isOutline = variant === 'outline';
  const isGhost = variant === 'ghost';
  const { colors } = useTheme();
  const styles = useThemedStyles((theme) => ({
    base: {
      flexDirection: 'row',
      paddingVertical: 10,
      paddingHorizontal: spacing.sm + 4,
      borderRadius: radius.md,
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: 48,
      minWidth: 0,
    },
    sm: {
      minHeight: 44,
      paddingVertical: 8,
      paddingHorizontal: spacing.sm + 6,
      borderRadius: radius.sm,
    },
    lg: {
      minHeight: 56,
      borderRadius: radius.lg,
    },
    iconTop: { minHeight: 60, flexDirection: 'column', paddingVertical: 6, paddingHorizontal: spacing.xs, borderRadius: radius.md },
    primary: { backgroundColor: theme.primaryDark },
    danger: { backgroundColor: theme.dangerSoft, borderWidth: 1, borderColor: theme.dangerSoft },
    outline: { backgroundColor: theme.surface, borderWidth: 1.5, borderColor: theme.border },
    ghost: { backgroundColor: theme.primarySoft, borderWidth: 0 },
    disabled: { opacity: 0.55 },
    content: { flexDirection: iconPosition === 'top' ? 'column' : 'row', alignItems: 'center', justifyContent: 'center', minWidth: 0, flexShrink: 1 },
    iconWrap: { marginRight: iconPosition === 'top' ? 0 : spacing.xs + 2, marginBottom: iconPosition === 'top' ? spacing.xs / 2 : 0, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    text: { color: theme.white, fontSize: 14, fontWeight: '800', letterSpacing: 0.1, textAlign: 'center', flexShrink: 1, minWidth: 0, includeFontPadding: false },
    textSm: { fontSize: 13 },
    outlineText: { color: theme.text },
    ghostText: { color: theme.primary },
    dangerText: { color: theme.danger },
  }));

  return (
    <Touchable
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint || title}
      accessibilityState={{ disabled: disabled || loading }}
      style={[
        styles.base,
        size === 'sm' && styles.sm,
        size === 'lg' && styles.lg,
        iconPosition === 'top' && styles.iconTop,
        isPrimary && styles.primary,
        isDanger && styles.danger,
        isOutline && styles.outline,
        isGhost && styles.ghost,
        disabled && styles.disabled,
      ]}
      pressedStyle={{ transform: [{ scale: 0.97 }] }}
      onPress={onPress}
      disabled={disabled || loading}
    >
      {loading ? (
          <ActivityIndicator color={isDanger ? colors.danger : isOutline || isGhost ? colors.primary : colors.white} size="small" />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <View style={styles.iconWrap}>
              {React.isValidElement(icon)
                ? icon
                : <Text style={[styles.text, isOutline && styles.outlineText, isGhost && styles.ghostText, isDanger && styles.dangerText]}>{icon}</Text>}
            </View>
          ) : null}
          <Text style={[styles.text, isOutline && styles.outlineText, isGhost && styles.ghostText, isDanger && styles.dangerText, size === 'sm' && styles.textSm]}>{title}</Text>
        </View>
      )}
    </Touchable>
  );
};
