import React, { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, Modal, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/tokens';
import { Icon } from '../components/Icon';
import { ProductCard } from '../components/ProductCard';
import { EmptyState } from '../components/EmptyState';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { getStockForAllProducts, addProduct, updateProduct, deleteProduct } from '../services/store';
import { validateProduct } from '../utils/helpers';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { PC_BRANDS, PC_BRAND_NAMES, brandMatches } from '../constants/brands';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';

const showErrorMessage = (title, message) => {
  if (Platform.OS === 'web' && typeof globalThis.alert === 'function') {
    globalThis.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
};

export const ProductsScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings } = useSettings();
  const { isGerant } = useAuth();
  const [products, setProducts] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [brand, setBrand] = useState('');
  const [brandPickerVisible, setBrandPickerVisible] = useState(false);
  const [brandPickerMode, setBrandPickerMode] = useState('filter');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productOptions, setProductOptions] = useState(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ nom: '', marque: '', caracteristiques: '', reference: '', prixAchat: '', prixVente: '', quantite: '1', categorie: 'PC' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const data = await getStockForAllProducts();
      setProducts(Array.isArray(data) ? data.filter(Boolean) : []);
      setLoadError('');
    } catch (error) {
      setLoadError(error?.message || 'Impossible de charger le stock.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProducts();
    }, [loadProducts])
  );

  const stats = {
    total: products.length,
    low: products.filter((p) => Number(p.stock ?? 0) <= Number(p.stockMin ?? 1)).length,
    ok: products.filter((p) => Number(p.stock ?? 0) > Number(p.stockMin ?? 1)).length,
  };

  const brandOptions = [
    ...PC_BRANDS.map((b) => ({ key: b.nom, label: b.nom, rang: b.rang, description: b.description })),
    ...[...new Set(products.map((p) => String(p.marque || '').trim()).filter(Boolean))]
      .filter((m) => !brandMatchesAnyStandard(m))
      .map((m) => ({ key: m, label: m, rang: null, description: null })),
  ];

  function brandMatchesAnyStandard(m) {
    return PC_BRAND_NAMES.some((name) => name.toLowerCase() === m.toLowerCase());
  }

  const filteredProducts = useMemo(() => products.filter((p) => {
    const q = search.toLowerCase();
    const nom = String(p.nom || 'Produit sans nom');
    const categorie = String(p.categorie || '');
    const matchSearch = !q || nom.toLowerCase().includes(q) || String(p.marque || '').toLowerCase().includes(q) || String(p.caracteristiques || '').toLowerCase().includes(q) || String(p.reference || '').toLowerCase().includes(q) || categorie.toLowerCase().includes(q);
    const matchFilter = filter === 'all' || (filter === 'low' && Number(p.stock ?? 0) <= Number(p.stockMin ?? 1)) || (filter === 'ok' && Number(p.stock ?? 0) > Number(p.stockMin ?? 1));
    const matchBrand = brandMatches(brand, p.marque);
    return matchSearch && matchFilter && matchBrand;
  }), [products, search, filter, brand]);

  const countFor = useCallback((nom) => products.filter((p) => brandMatches(nom, p.marque)).length, [products]);

  const openAddModal = () => {
    setEditingProduct(null);
    setForm({ nom: '', marque: '', caracteristiques: '', reference: '', prixAchat: '', prixVente: '', quantite: '1', categorie: (settings.categories || ['PC'])[0] || 'PC' });
    setErrors({});
    setModalVisible(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setForm({
      nom: product.nom || '',
      marque: product.marque || '',
      caracteristiques: product.caracteristiques || '',
      reference: product.reference || '',
      prixAchat: String(product.prixAchat ?? product.prix ?? ''),
      prixVente: String(product.prixVente ?? product.prix ?? ''),
      categorie: product.categorie || 'PC',
    });
    setErrors({});
    setModalVisible(true);
  };

  const handleProductOptions = (product) => setProductOptions(product);

  const handleConfirmDelete = async () => {
    if (!pendingDeleteProduct || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      const result = await deleteProduct(pendingDeleteProduct.id);
      if (!result.success) {
        setDeleteError(result.message || 'Le produit n’a pas pu être supprimé.');
        return;
      }
      setPendingDeleteProduct(null);
      await loadProducts();
    } catch (error) {
      setDeleteError(error?.message || 'Une erreur est survenue pendant la suppression.');
    } finally {
      setDeleting(false);
    }
  };

  const handleSave = async () => {
    if (saving) return;
    const validationErrors = validateProduct(form);
    if (Object.keys(validationErrors).length > 0) { setErrors(validationErrors); return; }
    setSaving(true);
    try {
      const result = editingProduct
        ? await updateProduct(editingProduct.id, form)
        : await addProduct({ ...form, quantite: form.quantite && Number(form.quantite) > 0 ? form.quantite : '1' });
      if (!result) throw new Error('Le produit n’a pas pu être enregistré. Réessayez.');
      setModalVisible(false);
      await loadProducts();
    } catch (error) {
      showErrorMessage('Enregistrement impossible', error?.message || 'Une erreur est survenue. Vérifiez votre espace de stockage puis réessayez.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.statsStrip}>
        <View style={[styles.statCell, styles.statTotal]}>
          <Text style={[styles.statValue, styles.statTotalValue]}>{stats.total}</Text>
          <Text style={[styles.statLabel, styles.statTotalLabel]}>Modèles</Text>
        </View>
        <View style={styles.statCell}>
          <Text style={[styles.statValue, { color: colors.primary }]}>{stats.ok}</Text>
          <Text style={styles.statLabel}>En rayon</Text>
        </View>
        <View style={[styles.statCell, stats.low > 0 && styles.statAlert]}>
          <Text style={[styles.statValue, { color: stats.low > 0 ? colors.danger : colors.text }]}>{stats.low}</Text>
          <Text style={[styles.statLabel, stats.low > 0 && styles.statAlertLabel]}>À réassortir</Text>
        </View>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Icon name="search" style="linear" size={20} color={colors.textMuted} />
          <TextInput style={styles.searchInput} placeholder="Rechercher produit, réf, catégorie..." placeholderTextColor={colors.textLight} value={search} onChangeText={setSearch} />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} style={styles.clearBtn} hitSlop={8} accessibilityRole="button" accessibilityLabel="Effacer la recherche">
              <Icon name="close-circle" style="linear" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.brandSection}>
        <TouchableOpacity style={[styles.brandDropdown, brand !== '' && styles.brandDropdownActive]} onPress={() => setBrandPickerVisible(true)} activeOpacity={0.8} accessibilityRole="button" accessibilityLabel={brand ? `Marque : ${brand}` : 'Filtrer par marque'} accessibilityHint="Ouvre le choix de marque">
          <Icon name="laptop" style="linear" size={18} color={colors.primary} />
          <Text style={[styles.brandDropdownText, brand !== '' && styles.brandDropdownTextActive]} numberOfLines={1}>
            {brand ? `Marque : ${brand}` : 'Toutes les marques'}
          </Text>
          <Icon name="arrow-down" style="linear" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <View style={styles.filters}>
        {[
          { id: 'all', label: 'Tous' },
          { id: 'ok', label: 'En rayon' },
          { id: 'low', label: stats.low > 0 ? `À réassortir (${stats.low})` : 'À réassortir' },
        ].map((f) => (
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

      {loadError ? (
        <View style={styles.loadError}>
          <Text style={styles.loadErrorText}>{loadError}</Text>
          <TouchableOpacity onPress={loadProducts} accessibilityRole="button">
            <Text style={styles.retryText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Render product list directly. Keep hooks at top-level. */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(item, index) => String(item.id || `product-${index}`)}
        renderItem={({ item }) => (
          <View style={styles.listRow}>
            <ProductCard
              product={item}
              onPress={() => navigation.navigate('ProductDetail', { productId: item.id })}
              noMargin
            />
            <TouchableOpacity
              style={styles.manageButton}
              onPress={() => handleProductOptions(item)}
              hitSlop={8}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`Gérer ${item.nom || 'ce produit'}`}
              accessibilityHint={isGerant ? 'Modifier ou supprimer ce produit' : 'Modifier ce produit'}
            >
              <Icon name="dots-h" style="linear" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<EmptyState icon="📦" title={loadError ? 'Stock indisponible' : search || filter !== 'all' || brand ? 'Aucun résultat' : 'Aucun produit'} message={loadError ? 'Vérifiez le stockage puis réessayez.' : search ? 'Essayez un autre mot-clé' : brand ? 'Aucun produit pour cette marque' : 'Ajoutez votre premier produit pour commencer'} />}
        contentContainerStyle={filteredProducts.length === 0 ? styles.emptyList : styles.list}
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        removeClippedSubviews={Platform.OS !== 'web'}
      />

      <TouchableOpacity style={styles.fab} onPress={openAddModal} activeOpacity={0.88} accessibilityRole="button" accessibilityLabel="Ajouter un produit">
        <Icon name="add" style="linear" size={22} color={colors.white} />
        <Text style={styles.fabText}>Ajouter</Text>
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>{editingProduct ? 'Modifier le produit' : 'Nouveau produit'}</Text>
            <Text style={styles.modalSubtitle}>Renseignez les informations du produit</Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Input label="Nom modèle *" value={form.nom} onChangeText={(v) => setForm({ ...form, nom: v })} placeholder="Ex: Pavilion 15" error={errors.nom} />
              <Text style={styles.inputLabel}>Marque *</Text>
              <TouchableOpacity
                style={[styles.brandSelectBtn, errors.marque && styles.inputError]}
                onPress={() => { setBrandPickerMode('form'); setBrandPickerVisible(true); }}
                activeOpacity={0.8}
              >
                <Text style={[styles.brandSelectText, !form.marque && styles.brandSelectPlaceholder]} numberOfLines={1}>
                  {form.marque || 'Sélectionner la marque du PC...'}
                </Text>
                <Icon name="arrow-down" style="linear" size={16} color={colors.textMuted} />
              </TouchableOpacity>
              {errors.marque ? <Text style={styles.errorText}>{errors.marque}</Text> : null}

              {!editingProduct && (
                <Input label="Quantité reçue *" value={form.quantite} onChangeText={(v) => setForm({ ...form, quantite: v })} keyboardType="numeric" placeholder="1" />
              )}

              <Input label="Caractéristiques" value={form.caracteristiques} onChangeText={(v) => setForm({ ...form, caracteristiques: v })} placeholder="Ex: i7, 16Go RAM, 512Go SSD" multiline />
              <Input label="Référence" value={form.reference} onChangeText={(v) => setForm({ ...form, reference: v })} placeholder="Auto si vide" />
              <View style={styles.row}>
                <View style={{ flex: 1, minWidth: 0 }}><Input label="Prix achat *" value={form.prixAchat} onChangeText={(v) => setForm({ ...form, prixAchat: v })} placeholder="0" keyboardType="numeric" error={errors.prixAchat} /></View>
                <View style={{ width: spacing.md }} />
                <View style={{ flex: 1, minWidth: 0 }}><Input label="Prix vente *" value={form.prixVente} onChangeText={(v) => setForm({ ...form, prixVente: v })} placeholder="0" keyboardType="numeric" error={errors.prixVente} /></View>
              </View>
              <Input label="Catégorie" value={form.categorie} onChangeText={(v) => setForm({ ...form, categorie: v })} placeholder="PC" />
              <View style={styles.modalActions}>
                <View style={styles.modalButton}><Button title="Annuler" variant="outline" onPress={() => setModalVisible(false)} /></View>
                <View style={styles.modalButton}><Button title={editingProduct ? 'Enregistrer' : 'Ajouter'} onPress={handleSave} loading={saving} disabled={saving} /></View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={!!productOptions} animationType="slide" transparent onRequestClose={() => setProductOptions(null)}>
        <View style={styles.actionOverlay}>
          <View style={styles.actionSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Gérer le produit</Text>
            <Text style={styles.modalSubtitle} numberOfLines={1}>{productOptions?.nom}</Text>
            <View style={styles.sheetActions}>
              <Button
                title="Modifier le produit"
                variant="outline"
                icon={<Icon name="edit" size={18} color={colors.text} />}
                onPress={() => { const product = productOptions; setProductOptions(null); openEditModal(product); }}
              />
              {isGerant ? (
                <Button
                  title="Supprimer le produit"
                  variant="danger"
                  icon={<Icon name="trash" size={18} color={colors.danger} />}
                  onPress={() => { setPendingDeleteProduct(productOptions); setDeleteError(''); setProductOptions(null); }}
                />
              ) : null}
              <Button title="Annuler" variant="ghost" onPress={() => setProductOptions(null)} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={!!pendingDeleteProduct} animationType="fade" transparent onRequestClose={() => !deleting && setPendingDeleteProduct(null)}>
        <View style={styles.actionOverlay}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIcon}><Icon name="trash" size={22} color={colors.danger} /></View>
            <Text style={styles.modalTitle}>Supprimer ce produit ?</Text>
            <Text style={styles.confirmText}>{pendingDeleteProduct?.nom} sera retiré de votre stock.</Text>
            {deleteError ? <Text style={styles.deleteError}>{deleteError}</Text> : null}
            <View style={styles.confirmActions}>
              <View style={{ flex: 1 }}><Button title="Garder" variant="outline" disabled={deleting} onPress={() => setPendingDeleteProduct(null)} /></View>
              <View style={{ flex: 1 }}><Button title="Supprimer" variant="danger" loading={deleting} disabled={deleting} onPress={handleConfirmDelete} /></View>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={brandPickerVisible} animationType="slide" transparent onRequestClose={() => setBrandPickerVisible(false)}>
        <View style={styles.brandPickerOverlay}>
          <View style={styles.brandPickerContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Choisir une marque de PC</Text>
            <Text style={styles.modalSubtitle}>{brandPickerMode === 'form' ? 'Sélectionnez la marque' : 'Les marques les plus courantes'}</Text>
            <FlatList
              data={brandPickerMode === 'form' ? brandOptions : [{ key: '', label: 'Toutes les marques', rang: null, description: null }, ...brandOptions]}
              keyExtractor={(item) => item.key}
              renderItem={({ item }) => {
                const selected = brandPickerMode === 'form'
                  ? form.marque.toLowerCase() === item.label.toLowerCase()
                  : (item.key === '' ? brand === '' : brand.toLowerCase() === item.key.toLowerCase());
                const count = item.key === '' ? products.length : countFor(item.label);
                return (
                  <TouchableOpacity
                    style={[styles.brandOption, selected && styles.brandOptionActive]}
                    onPress={() => {
                      if (brandPickerMode === 'form') {
                        setForm({ ...form, marque: item.label });
                        setErrors({ ...errors, marque: undefined });
                        setBrandPickerVisible(false);
                      } else {
                        setBrand(item.key);
                        setBrandPickerVisible(false);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.brandOptionLeft}>
                      {item.rang != null ? <View style={styles.brandOptionRank}><Text style={styles.brandOptionRankText}>{item.rang}</Text></View> : null}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.brandOptionText, selected && styles.brandOptionTextActive]}>{item.label}</Text>
                        {item.description ? <Text style={styles.brandOptionDesc} numberOfLines={2}>{item.description}</Text> : null}
                      </View>
                    </View>
                    {brandPickerMode === 'filter' && (
                      <View style={styles.brandOptionCount}>
                        <Text style={styles.brandOptionCountText}>{count}</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                );
              }}
              style={{ maxHeight: 380 }}
            />
            <View style={{ marginTop: spacing.md }}><Button title="Annuler" variant="outline" onPress={() => setBrandPickerVisible(false)} /></View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  statsStrip: { flexDirection: 'row', alignItems: 'stretch', gap: spacing.sm, marginHorizontal: spacing.md, marginTop: spacing.md, marginBottom: spacing.sm },
  statCell: { flex: 1, minWidth: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cardBorder, borderRadius: radius.lg, paddingHorizontal: spacing.xs, paddingVertical: spacing.sm + 2 },
  statTotal: { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark },
  statAlert: { backgroundColor: theme.dangerSoft, borderColor: theme.dangerSoft },
  statValue: { fontSize: 22, fontWeight: '900', color: theme.text, letterSpacing: -0.7 },
  statTotalValue: { color: theme.white },
  statLabel: { fontSize: 10, fontWeight: '700', color: theme.textMuted, marginTop: 3, textAlign: 'center', textTransform: 'uppercase', letterSpacing: 0.25 },
  statTotalLabel: { color: theme.onPrimaryDarkMuted },
  statAlertLabel: { color: theme.danger },
  searchWrap: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, borderWidth: 1, borderColor: theme.cardBorder, height: 50 },
  searchIcon: { fontSize: 16, color: theme.textMuted, marginRight: 8 },
  searchInput: { flex: 1, minWidth: 0, fontSize: 14, color: theme.text, fontWeight: '500' },
  clearBtn: { width: 26, height: 26, borderRadius: radius.sm, backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  clearText: { color: theme.textMuted, fontSize: 12, fontWeight: '700' },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginHorizontal: spacing.sm, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  brandSection: { paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  brandDropdown: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.pill, paddingHorizontal: spacing.md, height: 50, borderWidth: 1, borderColor: theme.cardBorder },
  brandDropdownActive: { borderColor: theme.primary, backgroundColor: theme.primarySoft },
  brandDropdownText: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '700', color: theme.text },
  brandDropdownTextActive: { color: theme.primary },
  brandQuickWrap: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: spacing.xs, marginTop: spacing.xs, marginBottom: spacing.xs },
  brandQuickChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border },
  brandQuickChipActive: { backgroundColor: theme.primarySoft, borderColor: theme.primary },
  brandQuickText: { fontSize: 13, fontWeight: '700', color: theme.textMuted },
  brandQuickTextActive: { color: theme.primary },
  brandPickerOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
  brandPickerContent: { backgroundColor: theme.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.lg },
  brandOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm + 2, paddingHorizontal: spacing.sm, borderRadius: radius.md, marginBottom: spacing.sm },
  brandOptionActive: { backgroundColor: theme.primarySoft },
  brandOptionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, marginRight: spacing.sm },
  brandOptionRank: { width: 28, height: 28, borderRadius: radius.sm, backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  brandOptionRankText: { fontSize: 12, fontWeight: '800', color: theme.textMuted },
  brandOptionText: { fontSize: 15, fontWeight: '600', color: theme.text },
  brandOptionTextActive: { color: theme.primary, fontWeight: '800' },
  brandOptionDesc: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 2 },
  brandOptionCount: { backgroundColor: theme.background, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, minWidth: 34, alignItems: 'center' },
  brandOptionCountText: { fontSize: 13, fontWeight: '800', color: theme.textMuted },
  chip: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.cardBorder },
  chipActive: { backgroundColor: theme.primaryDark, borderColor: theme.primaryDark },
  chipText: { fontSize: 13, fontWeight: '700', color: theme.textMuted },
  chipTextActive: { color: theme.white },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: 90 },
  listRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm + 2 },
  manageButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: spacing.sm,
    flexShrink: 0,
  },
  emptyList: { flexGrow: 1 },
  loadError: { marginHorizontal: spacing.md, padding: spacing.sm, borderRadius: radius.md, backgroundColor: theme.dangerSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  loadErrorText: { flex: 1, color: theme.danger, fontSize: 13, fontWeight: '600', marginRight: spacing.sm },
  retryText: { color: theme.primary, fontSize: 13, fontWeight: '800' },
  fab: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.lg,
    minHeight: 52,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: theme.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    shadowColor: '#1A6334',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  fabText: { color: theme.white, fontSize: 14, fontWeight: '800', marginLeft: spacing.xs },
  modalOverlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
  modalContent: { backgroundColor: theme.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '88%' },
  modalHandle: { width: 36, height: 4, borderRadius: 2, backgroundColor: theme.border, alignSelf: 'center', marginBottom: spacing.md },
  modalTitle: { fontSize: 19, fontWeight: '800', color: theme.text, textAlign: 'center', letterSpacing: -0.3 },
  modalSubtitle: { fontSize: 13, color: theme.textMuted, textAlign: 'center', marginTop: 4, marginBottom: spacing.md, fontWeight: '500' },
  row: { flexDirection: 'row' },
  modalActions: { flexDirection: 'row', marginHorizontal: spacing.sm, marginTop: spacing.md, paddingBottom: spacing.sm },
  modalButton: { flex: 1 },
  brandSelectBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 48, borderWidth: 1, borderColor: theme.border, marginBottom: spacing.md },
  brandSelectText: { flex: 1, minWidth: 0, fontSize: 14, fontWeight: '700', color: theme.text },
  brandSelectPlaceholder: { color: theme.textLight, fontWeight: '500' },
  inputLabel: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, marginBottom: 6 },
  errorText: { fontSize: 12, color: theme.danger, fontWeight: '600', marginTop: -8, marginBottom: spacing.sm },
  actionOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: theme.overlay },
  actionSheet: { backgroundColor: theme.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, paddingBottom: spacing.xl },
  sheetActions: { gap: spacing.sm },
  confirmCard: { margin: spacing.lg, backgroundColor: theme.surface, borderRadius: radius.xl, padding: spacing.lg, alignItems: 'center', borderWidth: 1, borderColor: theme.cardBorder },
  confirmIcon: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: theme.dangerSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  confirmText: { ...typography.small, color: theme.textMuted, textAlign: 'center', marginTop: spacing.xs },
  deleteError: { ...typography.caption, color: theme.danger, textAlign: 'center', marginTop: spacing.sm },
  confirmActions: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch', marginTop: spacing.lg },
});
