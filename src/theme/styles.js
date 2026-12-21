import { StyleSheet } from 'react-native';
import { spacing, radius } from './spacing';
import { typography } from './tokens';

export const createGlobalStyles = (theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  screenPadding: {
    padding: spacing.md,
  },
  card: {
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: theme.cardBorder,
  },
  cardElevated: {
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: theme.cardBorder,
  },
  pill: {
    borderRadius: radius.pill,
  },
  title: {
    ...typography.title,
    color: theme.text,
    letterSpacing: -0.6,
  },
  subtitle: {
    ...typography.subtitle,
    color: theme.text,
    letterSpacing: -0.2,
  },
  display: {
    ...typography.display,
    color: theme.text,
    letterSpacing: -1,
  },
  text: {
    ...typography.body,
    color: theme.textSecondary,
  },
  textMuted: {
    ...typography.small,
    color: theme.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spaceBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.background,
  },
  sectionLabel: {
    ...typography.small,
    fontWeight: '700',
    color: theme.textSecondary,
    letterSpacing: 0.1,
    marginBottom: spacing.sm,
  },
});
