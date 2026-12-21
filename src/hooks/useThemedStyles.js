import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/**
 * Crée des styles à partir du thème courant.
 * Usage: const styles = useThemedStyles((theme) => ({ container: { backgroundColor: theme.background } }));
 * Le `factory` doit être stable (défini au niveau module) pour éviter de recréer les styles à chaque render.
 */
export function useThemedStyles(factory) {
  const { colors } = useTheme();
  return useMemo(() => StyleSheet.create(factory(colors)), [colors, factory]);
}

export default useThemedStyles;