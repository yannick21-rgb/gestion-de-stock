import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Pressable } from 'react-native';
import { spacing, radius } from '../../theme/spacing';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { SettingsGroup } from '../../components/SettingsRow';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const StockInventoryScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update, ready } = useSettings();
  const { isGerant } = useAuth();
  const [stockMin, setStockMin] = useState('');
  const [newCat, setNewCat] = useState('');
  const [unite, setUnite] = useState('');

  useEffect(() => {
    if (ready) {
      setStockMin(String(settings.stockMinDefaut ?? 2));
      setUnite(settings.uniteDefaut || 'pièce');
    }
  }, [ready]);

  const saveSeuil = async () => {
    if (!isGerant) return;
    const n = Number(stockMin);
    if (Number.isNaN(n) || n < 0) { Alert.alert('Seuil invalide', 'Veuillez saisir un nombre positif'); return; }
    try {
      await update({ stockMinDefaut: n });
    } catch (error) {
      Alert.alert('Enregistrement impossible', error?.message || 'Réessayez.');
      return;
    }
    Alert.alert('Enregistré', `Seuil par défaut : ${n} — appliqué aux nouveaux produits`);
  };

  const saveUnite = async () => {
    if (!isGerant || !unite.trim()) return;
    try {
      await update({ uniteDefaut: unite.trim() });
    } catch (error) {
      Alert.alert('Enregistrement impossible', error?.message || 'Réessayez.');
    }
  };

  const addCategory = async () => {
    if (!isGerant || !newCat.trim()) return;
    const cats = [...(settings.categories || []), newCat.trim()].filter((v, i, a) => a.indexOf(v) === i);
    try {
      await update({ categories: cats });
      setNewCat('');
    } catch (error) {
      Alert.alert('Enregistrement impossible', error?.message || 'Réessayez.');
    }
  };

  const removeCategory = async (cat) => {
    if (!isGerant) return;
    try {
      await update({ categories: (settings.categories || []).filter((c) => c !== cat) });
    } catch (error) {
      Alert.alert('Enregistrement impossible', error?.message || 'Réessayez.');
    }
  };

  if (!ready) return null;

  if (!isGerant) {
    return (
      <View style={styles.container}>
        <View style={styles.restrictedCard}>
          <Text style={styles.restrictedTitle}>Réservé au gérant</Text>
          <Text style={styles.restrictedText}>
            Les réglages de stock par défaut, les catégories et les unités sont gérés par le gérant.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.note}>Boutique unique — pas de multi-organisation.</Text>
      <SettingsGroup label="Seuil par défaut">
        <View style={styles.pad}>
          <Input label="Stock minimum appliqué aux nouveaux produits" value={stockMin} onChangeText={setStockMin} keyboardType="numeric" placeholder="ex: 2" />
          <Button title="Enregistrer le seuil" variant="ghost" onPress={saveSeuil} />
        </View>
      </SettingsGroup>
      <SettingsGroup label={`Catégories (${(settings.categories || []).length})`}>
        <View style={styles.pad}>
          {(settings.categories || []).map((c) => (
            <View key={c} style={styles.catRow}>
              <Text style={styles.catText}>{c}</Text>
              <Pressable onPress={() => removeCategory(c)} hitSlop={12} style={styles.deleteBtn}>
                <Icon name="trash" style="linear" size={18} color={colors.danger} />
              </Pressable>
            </View>
          ))}
          <Input label="Nouvelle catégorie" value={newCat} onChangeText={setNewCat} placeholder="ex: Accessoires" />
          <Button title="Ajouter" variant="outline" onPress={addCategory} />
        </View>
      </SettingsGroup>
      <SettingsGroup label="Unité par défaut">
        <View style={styles.pad}>
          <Input label="Unité" value={unite} onChangeText={setUnite} placeholder="pièce" />
          <Button title="Enregistrer l'unité" variant="ghost" onPress={saveUnite} />
        </View>
      </SettingsGroup>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  note: { fontSize: 12, color: theme.textMuted, textAlign: 'center', marginBottom: spacing.sm },
  pad: { padding: spacing.md },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.borderLight, marginBottom: spacing.sm },
  catText: { fontSize: 15, fontWeight: '700', color: theme.text },
  deleteBtn: { padding: 6 },
  restrictedCard: { margin: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, borderWidth: 1, borderColor: theme.cardBorder },
  restrictedTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  restrictedText: { fontSize: 13, color: theme.textMuted, marginTop: 6, lineHeight: 18 },
});
