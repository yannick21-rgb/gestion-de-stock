import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { Icon } from './Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const ICON_ALIASES = {
  '📦': 'box',
  '📋': 'lists',
  '📅': 'calendar',
  '📊': 'chart',
  'swap-horizontal': 'arrow-left-right',
  'checkmark-circle': 'tick-circle',
  warning: 'shield-warning',
  search: 'search',
  add: 'add',
};

export const EmptyState = ({ icon, title, message }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const safeIcon = ICON_ALIASES[icon] || icon;
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Icon name={safeIcon} style="linear" size={48} color={colors.primary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message && <Text style={styles.message}>{message}</Text>}
    </View>
  );
};

const createStyles = (theme) => ({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl * 2,
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: theme.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.text,
    textAlign: 'center',
    marginBottom: spacing.xs,
    letterSpacing: -0.2,
  },
  message: {
    fontSize: 13,
    color: theme.textMuted,
    textAlign: 'center',
    lineHeight: 19,
    fontWeight: '500',
  },
});
