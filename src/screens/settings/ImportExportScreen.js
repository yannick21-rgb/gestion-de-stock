import React, { useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert } from 'react-native';
import { spacing, radius } from '../../theme/spacing';
import { Button } from '../../components/Button';
import { exportProductsCsv, exportMovementsCsv, importProductsCsv, csvNeedsInstall } from '../../services/csv';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const ImportExportScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { refresh } = useSettings();
  const { isGerant } = useAuth();
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(null);

  const run = async (key, fn) => {
    setLoading(key);
    setMsg(null);
    try {
      const res = await fn();
      await refresh();
      if (res.success === false) {
        setMsg(res.message);
      } else if (res.uri) {
        setMsg(`Fichier partagé : ${res.uri.split('/').pop()}`);
      } else if (res.count !== undefined) {
        setMsg(`${res.count} produit(s) importé(s)${res.errors?.length ? `, ${res.errors.length} erreur(s)` : ''}`);
        if (res.errors?.length) Alert.alert('Import terminé avec erreurs', res.errors.slice(0, 5).join('\n'));
      }
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Export CSV</Text>
        <Text style={styles.cardSub}>Séparateur point-virgule, encodage UTF-8</Text>
        <Button title="Exporter produits.csv" variant="primary" loading={loading === 'exp-p'} onPress={() => run('exp-p', exportProductsCsv)} />
        <View style={styles.gap} />
        <Button title="Exporter mouvements.csv" variant="outline" loading={loading === 'exp-m'} onPress={() => run('exp-m', exportMovementsCsv)} />
      </View>
      {isGerant ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Import CSV</Text>
          <Text style={styles.cardSub}>Colonnes : nom;marque;caracteristiques;reference;prixAchat;prixVente;stockMin;categorie</Text>
          <Button title="Importer produits.csv" variant="ghost" loading={loading === 'imp'} onPress={() => run('imp', importProductsCsv)} />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Import CSV</Text>
          <Text style={styles.cardSub}>L’import de produits est réservé au gérant.</Text>
        </View>
      )}
      {msg ? <Text style={styles.msg}>{msg}</Text> : null}
      {csvNeedsInstall() ? <Text style={styles.warn}>Modules manquants : npx expo install expo-file-system expo-sharing expo-document-picker</Text> : null}
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  cardSub: { fontSize: 12, color: theme.textMuted, marginTop: 2, marginBottom: spacing.md },
  msg: { fontSize: 13, fontWeight: '600', color: theme.text, marginTop: spacing.sm, textAlign: 'center' },
  warn: { fontSize: 12, color: theme.warning, fontWeight: '600', marginTop: spacing.sm, textAlign: 'center' },
});
