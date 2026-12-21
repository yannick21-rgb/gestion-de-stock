import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';
import { spacing, radius } from '../../theme/spacing';

export const AboutLegalScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
  <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.card}>
      <View style={styles.aboutRow}>
        <View style={styles.logoCircle}><Text style={styles.logo}>◈</Text></View>
        <View>
          <Text style={styles.aboutName}>GestionStock</Text>
          <Text style={styles.aboutVersion}>Version 1.0.0</Text>
        </View>
      </View>
      <Text style={styles.aboutDesc}>Gérez vos produits, suivez les mouvements et évitez les ruptures de stock.</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Conditions d’utilisation</Text>
      <Text style={styles.legal}>Application de gestion de stock pour boutique unique, usage hors-ligne. Vos données restent sur votre appareil.</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Confidentialité</Text>
      <Text style={styles.legal}>Aucune donnée transmise à un serveur en V1. Les notifications push utilisent uniquement le token Expo sur votre appareil.</Text>
    </View>
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Licences</Text>
      <Text style={styles.legal}>React Native, Expo et React Navigation — voir leurs licences respectives.</Text>
    </View>
  </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  legal: { fontSize: 13, color: theme.textMuted, marginTop: 4, lineHeight: 19 },
  aboutRow: { flexDirection: 'row', alignItems: 'center',  marginBottom: spacing.sm },
  logoCircle: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: theme.primaryDark, justifyContent: 'center', alignItems: 'center' },
  logo: { color: theme.white, fontSize: 20, fontWeight: '800' },
  aboutName: { fontSize: 15, fontWeight: '800', color: theme.text },
  aboutVersion: { fontSize: 12, color: theme.textMuted, marginTop: 1 },
  aboutDesc: { fontSize: 13, color: theme.textSecondary, lineHeight: 19 },
});
