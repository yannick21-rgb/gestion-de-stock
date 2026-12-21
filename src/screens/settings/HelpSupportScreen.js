import React from 'react';
import { ScrollView, View, Text, StyleSheet, Linking } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';
import { spacing, radius } from '../../theme/spacing';
import { Button } from '../../components/Button';

const FAQS = [
  { q: 'Comment ajouter un produit ?', a: 'Onglet Stock → bouton + → renseignez nom, marque, prix achat/vente et seuil minimum.' },
  { q: 'Comment enregistrer une vente ?', a: 'Onglet Mouvements → Sortie → choisissez le produit et la quantité.' },
];

export const HelpSupportScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
  <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    {FAQS.map((f) => (
      <View key={f.q} style={styles.card}>
        <Text style={styles.q}>{f.q}</Text>
        <Text style={styles.a}>{f.a}</Text>
      </View>
    ))}
    <View style={styles.card}>
      <Text style={styles.q}>Contacter le support</Text>
      <Text style={styles.a}>Un bug, une suggestion ? Écrivez-nous, réponse sous 48h.</Text>
      <Button title="Signaler un problème" variant="ghost" onPress={() => Linking.openURL('https://github.com/anomalyco/opencode/issues')} />
    </View>
  </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  q: { fontSize: 15, fontWeight: '800', color: theme.text },
  a: { fontSize: 13, color: theme.textSecondary, marginTop: 4, marginBottom: spacing.sm, lineHeight: 19 },
});
