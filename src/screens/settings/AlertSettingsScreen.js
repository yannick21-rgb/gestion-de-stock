import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, Switch, Alert } from 'react-native';
import { spacing, radius } from '../../theme/spacing';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useSettings } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import { SettingsGroup } from '../../components/SettingsRow';
import { getStockForAllProducts, updateProductStockMin } from '../../services/store';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const AlertSettingsScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update, ready } = useSettings();
  const { isGerant } = useAuth();
  const [alertesActive, setAlertesActive] = useState(true);
  const [products, setProducts] = useState([]);
  const [modified, setModified] = useState({});

  useEffect(() => {
    if (ready) {
      setAlertesActive(settings.alertesActive !== false);
      loadProducts();
    }
  }, [ready]);

  const loadProducts = async () => {
    const all = await getStockForAllProducts();
    setProducts(all.map((p) => ({ ...p, editMin: String(p.stockMin) })));
  };

  const toggleAlertes = async (val) => {
    if (!isGerant) return;
    setAlertesActive(val);
    try {
      await update({ alertesActive: val });
    } catch (error) {
      setAlertesActive(!val);
      Alert.alert('Modification impossible', error?.message || 'Réessayez.');
    }
  };

  const onEditMin = (id, val) => {
    setModified((prev) => ({ ...prev, [id]: val }));
    setProducts((prev) => prev.map((p) => p.id === id ? { ...p, editMin: val } : p));
  };

  const saveProductMin = async (id) => {
    const val = modified[id];
    if (val === undefined) return;
    const n = Number(val);
    if (Number.isNaN(n) || n < 0) return;
    await updateProductStockMin(id, n);
    setModified((prev) => { const c = { ...prev }; delete c[id]; return c; });
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Text style={styles.note}>Configurez les alertes de stock bas pour chaque produit</Text>
      {isGerant ? (
        <SettingsGroup label="Activation">
          <View style={styles.toggleRow}>
            <View style={styles.toggleLeft}>
              <Icon name="notification" style="linear" size={20} color={colors.primary} />
              <View>
                <Text style={styles.toggleLabel}>Alertes actives</Text>
                <Text style={styles.toggleSub}>Notifications quand le stock atteint le seuil</Text>
              </View>
            </View>
            <Switch value={alertesActive} onValueChange={toggleAlertes} trackColor={{ false: colors.border, true: colors.primarySoft }} thumbColor={alertesActive ? colors.primary : colors.textMuted} />
          </View>
        </SettingsGroup>
      ) : (
        <Text style={styles.note}>L’activation globale des alertes est gérée par le gérant.</Text>
      )}

      <SettingsGroup label={`Seuils par produit (${products.length})`}>
        {products.map((p) => {
          const isModified = modified[p.id] !== undefined;
          return (
            <View key={p.id} style={styles.productRow}>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{p.nom}</Text>
                <Text style={styles.productStock}>Stock actuel : {p.stock}</Text>
              </View>
              <View style={styles.productInput}>
                <Input value={p.editMin} onChangeText={(v) => onEditMin(p.id, v)} keyboardType="numeric" placeholder="0" />
              </View>
              {isModified && (
                <Pressable onPress={() => saveProductMin(p.id)} style={styles.saveBtn} hitSlop={8}>
                  <Icon name="tick-circle" style="linear" size={16} color={colors.primary} />
                </Pressable>
              )}
            </View>
          );
        })}
      </SettingsGroup>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  note: { fontSize: 12, color: theme.textMuted, textAlign: 'center', marginBottom: spacing.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md },
  toggleLeft: { flexDirection: 'row', alignItems: 'center', marginHorizontal: spacing.sm, flex: 1, minWidth: 0 },
  toggleLabel: { fontSize: 15, fontWeight: '700', color: theme.text },
  toggleSub: { fontSize: 12, color: theme.textMuted, marginTop: 1 },
  productRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.borderLight, marginHorizontal: spacing.sm },
  productInfo: { flex: 1, minWidth: 0 },
  productName: { fontSize: 14, fontWeight: '700', color: theme.text },
  productStock: { fontSize: 12, color: theme.textMuted, marginTop: 1 },
  productInput: { width: 64 },
  saveBtn: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: theme.primarySoft, justifyContent: 'center', alignItems: 'center' },
});
