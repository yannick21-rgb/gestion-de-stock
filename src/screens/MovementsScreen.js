import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, Modal, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { MovementItem } from '../components/MovementItem';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { getAllMovements, getStockForAllProducts, addMovement, deleteMovement } from '../services/store';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { playScanFeedback } from '../services/feedback';
import { Icon } from '../components/Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const FILTERS = [
  { id: 'tous', label: 'Tous' },
  { id: 'entree', label: 'Entrées' },
  { id: 'sortie', label: 'Sorties' },
  { id: 'ajustement', label: 'Ajustements' },
];

export const MovementsScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatDate, settings } = useSettings();
  const { isGerant } = useAuth();
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState('tous');
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [movementType, setMovementType] = useState('entree');
  const [form, setForm] = useState({ quantite: '', prixUnitaire: '', note: '' });
  const [errors, setErrors] = useState({});
  const [productPickerVisible, setProductPickerVisible] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);

  const loadData = useCallback(async () => {
    const [m, p] = await Promise.all([getAllMovements(), getStockForAllProducts()]);
    setMovements(m);
    setProducts(p);
  }, []);
  const PRODUCT_OPTION_HEIGHT = 64;
  useFocusEffect(
    useCallback(() => {
      // InteractionManager a été retiré de React Native : on charge directement.
      loadData();
      return () => {};
    }, [loadData])
  );

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const getProductName = useCallback((id) => productMap.get(id)?.nom || 'Produit inconnu', [productMap]);

  const filteredMovements = useMemo(() => {
    if (filter === 'tous') return movements;
    return movements.filter((m) => m.type === filter);
  }, [movements, filter]);

  const openAddModal = (type) => {
    setMovementType(type);
    setSelectedProduct(null);
    setForm({ quantite: '', prixUnitaire: '', note: '' });
    setErrors({});
    setProductPickerVisible(true);
  };

  const selectProduct = (product) => {
    setSelectedProduct(product);
    const sugg = movementType === 'entree' ? (product.prixAchat ?? product.prix ?? '') : movementType === 'sortie' ? (product.prixVente ?? product.prix ?? '') : '';
    setForm({ quantite: '', prixUnitaire: String(sugg), note: '' });
    setProductPickerVisible(false);
    setModalVisible(true);
  };

  const handleAddMovement = async () => {
    if (savingMovement) return;
    const e = {};
    if (!selectedProduct) { setErrors({ quantite: 'Produit requis' }); return; }
    const qty = Number(form.quantite) || 0;
    if (!form.quantite || Number.isNaN(qty)) e.quantite = 'Quantité requise';
    else if (movementType === 'ajustement') {
      if (qty === 0) e.quantite = 'Delta ≠ 0 requis';
    } else if (qty <= 0) e.quantite = 'Quantité > 0 requise';
    if (movementType !== 'ajustement' && (!form.prixUnitaire || !Number.isFinite(Number(form.prixUnitaire)) || Number(form.prixUnitaire) < 0)) e.prixUnitaire = 'Saisissez un prix valide (0 ou plus)';
    if (movementType === 'sortie' && qty > (selectedProduct.stock ?? 0)) e.quantite = 'Stock insuffisant';
    if (Object.keys(e).length) { setErrors(e); return; }
    setSavingMovement(true);
    try {
      const result = await addMovement({ produitId: selectedProduct.id, type: movementType, quantite: qty, prixUnitaire: movementType === 'ajustement' ? 0 : Number(form.prixUnitaire), note: form.note });
      if (!result.success) { setErrors({ quantite: result.message }); return; }
      setModalVisible(false);
      playScanFeedback();
      await loadData();
    } catch (error) {
      setErrors({ quantite: error?.message || 'Le mouvement n’a pas pu être enregistré.' });
    } finally {
      setSavingMovement(false);
    }
  };

  const confirmDelete = (id) => {
    const run = async () => {
      await deleteMovement(id);
      loadData();
    };
    if (Platform.OS === 'web' && typeof globalThis.confirm === 'function') {
      if (globalThis.confirm("Supprimer ce mouvement ?\n\nL'historique sera mis à jour définitivement.")) run();
      return;
    }
    Alert.alert('Supprimer ce mouvement ?', "L'historique sera mis à jour définitivement.", [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: run },
    ]);
  };

  const renderItem = useCallback(({ item }) => (
    <MovementItem
      movement={item}
      productName={getProductName(item.produitId)}
      onDelete={isGerant ? () => confirmDelete(item.id) : undefined}
    />
  ), [getProductName, isGerant, loadData]);

  return (
    <View style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.heroTitle}>{filteredMovements.length} mouvements enregistrés</Text>
        <Text style={styles.heroSub}>Entrées, sorties et ajustements, dans l'ordre récent</Text>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.id}
            style={[styles.chip, filter === f.id && styles.chipActive]}
            onPress={() => setFilter(f.id)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={f.label}
            accessibilityState={{ selected: filter === f.id }}
          >
            <Text style={[styles.chipText, filter === f.id && styles.chipTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.actions}>
        <View style={styles.actionFlex}><Button title="Entrée" iconPosition="top" size="sm" icon={<Icon name="arrow-down" size={16} color={colors.white} />} accessibilityHint="Enregistrer une entrée de stock" onPress={() => openAddModal('entree')} /></View>
        <View style={styles.actionFlex}><Button title="Sortie" variant="danger" iconPosition="top" size="sm" icon={<Icon name="arrow-up" size={16} color={colors.danger} />} accessibilityHint="Enregistrer une vente ou sortie" onPress={() => openAddModal('sortie')} /></View>
        <View style={styles.actionFlex}><Button title="Ajuster" variant="outline" iconPosition="top" size="sm" icon={<Icon name="weighing-scale" size={16} color={colors.textSecondary} />} accessibilityHint="Corriger la quantité en stock" onPress={() => openAddModal('ajustement')} /></View>
      </View>

      <FlatList
        data={filteredMovements}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<EmptyState icon="swap-horizontal" title="Aucun mouvement" message="Enregistrez une entrée, sortie ou ajustement pour alimenter l'historique" />}
        contentContainerStyle={filteredMovements.length === 0 ? styles.emptyList : styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={15}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews
      />

      <Modal visible={productPickerVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choisir un produit</Text>
            <Text style={styles.modalSub}>{movementType === 'ajustement' ? 'Ajustement (delta ±)' : movementType === 'entree' ? 'Achat / entrée' : 'Vente / sortie'}</Text>
            <FlatList
              data={products}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.productOption} onPress={() => selectProduct(item)} activeOpacity={0.7}>
                  <View style={styles.productIcon}><Icon name="box" style="linear" size={20} color={colors.textMuted} /></View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={styles.productOptionName} numberOfLines={1}>{item.nom}</Text>
                    <Text style={styles.productOptionRef} numberOfLines={1}>{item.reference}</Text>
                  </View>
                  <View style={[styles.stockPill, item.stock <= (item.stockMin ?? 1) && styles.stockPillLow]}>
                    <Text style={[styles.productOptionStock, item.stock <= (item.stockMin ?? 1) && { color: colors.danger }]}>{item.stock}</Text>
                  </View>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<Text style={styles.noProducts}>Aucun produit disponible</Text>}
              getItemLayout={(data, index) => ({ length: PRODUCT_OPTION_HEIGHT, offset: PRODUCT_OPTION_HEIGHT * index, index })}
              style={{ maxHeight: 320 }}
            />
            <View style={{ marginTop: spacing.md }}><Button title="Annuler" variant="outline" onPress={() => setProductPickerVisible(false)} /></View>
          </View>
        </View>
      </Modal>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>
              {movementType === 'entree' ? 'Achat / Entrée PC' : movementType === 'sortie' ? 'Vente / Sortie PC' : 'Ajustement de stock'}
            </Text>
            {selectedProduct && <Text style={styles.selectedProduct}>{selectedProduct.marque ? `${selectedProduct.marque} ` : ''}{selectedProduct.nom} (stock {selectedProduct.stock} {settings.uniteDefaut || ''})</Text>}
            <Text style={styles.autoDate}>Date et heure auto : {formatDate(new Date().toISOString())}</Text>
            {movementType === 'ajustement' && <View style={styles.adjustPreview}><Text style={styles.adjustPreviewText}>Stock réel ⇐ stock {selectedProduct?.stock ?? 0} {settings.uniteDefaut || ''} {(() => { const q = Number(form.quantite) || 0; return q !== 0 ? `Δ ${q > 0 ? '+' : ''}${q} → ${(selectedProduct?.stock ?? 0) + q}` : ''; })()}</Text></View>}
            <View style={styles.formRow}>
                <View style={styles.formField}><Input label={movementType === 'ajustement' ? 'Delta (Δ) *' : 'Quantité *'} value={form.quantite} onChangeText={(v) => setForm({ ...form, quantite: v })} placeholder={movementType === 'ajustement' ? 'ex: +5 ou −3' : '0'} keyboardType="numeric" error={errors.quantite} /></View>
                {movementType === 'ajustement' ? (
                  <View style={styles.formField}><View style={styles.deltaHint}><Text style={styles.deltaHintText}>Écart constaté. Une valeur négative réduit le stock.</Text></View></View>
                ) : (
                  <View style={styles.formField}><Input label={movementType === 'entree' ? "Prix d'achat *" : 'Prix de vente *'} value={form.prixUnitaire} onChangeText={(v) => setForm({ ...form, prixUnitaire: v })} placeholder="0" keyboardType="numeric" error={errors.prixUnitaire} /></View>
                )}
              </View>
              <Input label="Note" value={form.note} onChangeText={(v) => setForm({ ...form, note: v })} placeholder="Optionnel" multiline />
              <View style={styles.modalActions}>
                <View style={styles.modalButton}><Button title="Annuler" variant="outline" disabled={savingMovement} onPress={() => setModalVisible(false)} /></View>
                <View style={styles.modalButton}><Button title="Valider" variant={movementType === 'sortie' ? 'danger' : 'primary'} loading={savingMovement} disabled={savingMovement} onPress={handleAddMovement} /></View>
              </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  hero: { backgroundColor: theme.surface, paddingHorizontal: spacing.md, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.cardBorder },
  heroTitle: { fontSize: 19, fontWeight: '800', color: theme.text, letterSpacing: -0.4 },
  heroSub: { fontSize: 13, color: theme.textSecondary, fontWeight: '500', marginTop: 2 },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  chip: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border },
  chipActive: { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark },
  chipText: { fontSize: 13, fontWeight: '700', color: theme.textMuted },
  chipTextActive: { color: theme.white },
  actions: { flexDirection: 'row', marginHorizontal: spacing.sm, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  actionFlex: { flex: 1, minWidth: 0, marginHorizontal: spacing.xs },
  list: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  emptyList: { flexGrow: 1 },
  modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '78%' },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: theme.border, alignSelf: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: 18, fontWeight: '800', color: theme.text, textAlign: 'center', letterSpacing: -0.3 },
  modalSub: { fontSize: 13, color: theme.textMuted, textAlign: 'center', marginTop: 2, marginBottom: spacing.sm, fontWeight: '500' },
  autoDate: { fontSize: 12, color: theme.textMuted, textAlign: 'center', marginTop: 4, marginBottom: 8, fontWeight: '600' },
  selectedProduct: { fontSize: 13, color: theme.primary, fontWeight: '700', textAlign: 'center', marginTop: 4, marginBottom: spacing.md },
  adjustPreview: { backgroundColor: theme.primarySoft, borderRadius: radius.md, padding: spacing.sm + 2, marginBottom: spacing.md },
  adjustPreviewText: { fontSize: 12, color: theme.primary, fontWeight: '700', textAlign: 'center' },
  deltaHint: { backgroundColor: theme.background, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  deltaHintText: { fontSize: 12, color: theme.textMuted, fontWeight: '600', textAlign: 'center' },
  productOption: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm + 4, paddingHorizontal: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, backgroundColor: theme.surface, marginBottom: spacing.sm },
  productIcon: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: theme.primarySoft, justifyContent: 'center', alignItems: 'center', marginRight: spacing.sm },
  productOptionName: { fontSize: 14, color: theme.text, fontWeight: '700' },
  productOptionRef: { fontSize: 12, color: theme.textMuted, fontWeight: '500' },
  stockPill: { backgroundColor: theme.primarySoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, minWidth: 42, alignItems: 'center' },
  stockPillLow: { backgroundColor: theme.dangerSoft },
  productOptionStock: { fontSize: 14, color: theme.primary, fontWeight: '800' },
  noProducts: { textAlign: 'center', color: theme.textMuted, paddingVertical: spacing.lg, fontWeight: '500' },
  modalActions: { flexDirection: 'row',  marginTop: spacing.md },
  modalButton: { flex: 1 },
  formRow: { flexDirection: 'row', gap: spacing.sm, minWidth: 0 },
  formField: { flex: 1, minWidth: 0, justifyContent: 'center' },
});
