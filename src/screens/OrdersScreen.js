import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Modal, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius, shadow } from '../theme/spacing';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { getAllOrders, addOrder, updateOrderStatus, deleteOrder } from '../services/store';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { Icon } from '../components/Icon';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const OrdersScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { formatCurrency, formatDate, settings } = useSettings();
  const { isGerant } = useAuth();
  const [orders, setOrders] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [orderType, setOrderType] = useState('achat');
  const [form, setForm] = useState({ marque: '', caracteristiques: '', quantite: '1', prixEstime: '', client: '', datePrevue: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [screenError, setScreenError] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await getAllOrders());
      setScreenError('');
    } catch (error) {
      setScreenError(error?.message || 'Impossible de charger les commandes.');
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const openModal = (type) => {
    setOrderType(type);
    setForm({ marque: '', caracteristiques: '', quantite: '1', prixEstime: '', client: '', datePrevue: '' });
    setErrors({});
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (saving) return;
    const e = {};
    if (!form.marque.trim()) e.marque = 'Marque requise';
    const qty = Number(form.quantite);
    if (!form.quantite || !Number.isFinite(qty) || qty <= 0) e.quantite = 'Quantité > 0 requise';
    const estimatedPrice = form.prixEstime.trim() === '' ? 0 : Number(form.prixEstime);
    if (!Number.isFinite(estimatedPrice) || estimatedPrice < 0) e.prixEstime = 'Saisissez un montant positif ou nul';
    const dateOnly = form.datePrevue.trim();
    const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(dateOnly) ? new Date(`${dateOnly}T00:00:00.000Z`) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== dateOnly) e.datePrevue = 'Saisissez une date valide au format AAAA-MM-JJ';
    if (orderType === 'commande' && !form.client.trim()) e.client = 'Nom client requis';
    if (Object.keys(e).length) { setErrors(e); return; }
    setSaving(true);
    setErrors({});
    try {
      await addOrder({ type: orderType, ...form, datePrevue: parsedDate.toISOString() });
      setModalVisible(false);
      await load();
    } catch (error) {
      setErrors({ form: error?.message || 'La commande n’a pas pu être enregistrée.' });
    } finally {
      setSaving(false);
    }
  };

  const markComplete = async (id) => {
    if (busyOrderId) return;
    setBusyOrderId(id);
    setScreenError('');
    try {
      const result = await updateOrderStatus(id, 'termine');
      if (!result) throw new Error('Cette commande est introuvable.');
      await load();
    } catch (error) {
      setScreenError(error?.message || 'Le statut n’a pas pu être mis à jour.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const removeOrder = async (id) => {
    if (busyOrderId) return;
    setBusyOrderId(id);
    setScreenError('');
    try {
      await deleteOrder(id);
      await load();
    } catch (error) {
      setScreenError(error?.message || 'La commande n’a pas pu être supprimée.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const confirmRemoveOrder = (id) => {
    if (Platform.OS === 'web' && typeof globalThis.confirm === 'function') {
      if (globalThis.confirm('Supprimer cette commande ?')) removeOrder(id);
      return;
    }
    Alert.alert('Supprimer cette commande ?', 'Cette action retirera la commande de la liste.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: () => removeOrder(id) },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={[styles.pill, item.type === 'achat' ? styles.pillBuy : styles.pillSell]}>
          <Text style={styles.pillText}>{item.type === 'achat' ? 'Achat prévu' : 'Commande client'}</Text>
        </View>
        <Text style={styles.date}>{formatDate(item.datePrevue)}</Text>
      </View>
      <Text style={styles.marque}>{item.marque} × {item.quantite} {settings.uniteDefaut || ''}</Text>
      {!!item.caracteristiques && <Text style={styles.specs} numberOfLines={2}>{item.caracteristiques}</Text>}
      {!!item.client && <Text style={styles.client}>Client : {item.client}</Text>}
      <Text style={styles.price}>{formatCurrency(item.prixEstime)} estimé</Text>
      <View style={styles.actions}>
        {item.statut === 'prevu' && (
          <TouchableOpacity style={styles.btnDone} disabled={busyOrderId === item.id} onPress={() => markComplete(item.id)}>
            <Text style={styles.btnDoneText}>{busyOrderId === item.id ? '…' : 'Terminé'}</Text>
          </TouchableOpacity>
        )}
        {isGerant ? (
          <TouchableOpacity style={styles.btnDel} disabled={busyOrderId === item.id} onPress={() => confirmRemoveOrder(item.id)}>
            <Text style={styles.btnDelText}>{busyOrderId === item.id ? '…' : 'Supprimer'}</Text>
          </TouchableOpacity>
        ) : null}
        {item.statut === 'termine' && <Text style={styles.done}>✓ terminé</Text>}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.ordersIntro}>
        <Text style={styles.ordersSub}>Planifiez un achat fournisseur ou une commande client</Text>
      </View>
      <View style={styles.topActions}>
        <View style={{ flex: 1, minWidth: 0 }}><Button title="Achat prévu" iconPosition="top" icon={<Icon name="cart" size={16} color={colors.white} />} accessibilityHint="Planifier un achat fournisseur" onPress={() => openModal('achat')} /></View>
        <View style={{ flex: 1, minWidth: 0 }}><Button title="Commande client" variant="outline" iconPosition="top" icon={<Icon name="bag" size={16} color={colors.primary} />} accessibilityHint="Enregistrer une commande client" onPress={() => openModal('commande')} /></View>
      </View>
      {screenError ? <Text style={styles.screenError}>{screenError}</Text> : null}
      <FlatList
        data={orders}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        ListEmptyComponent={<EmptyState icon="📅" title="Rien de programmé" message="Planifiez un achat fournisseur ou une commande client" />}
        contentContainerStyle={styles.list}
      />
      <Modal visible={modalVisible} animationType="slide" transparent>
        <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{orderType === 'achat' ? 'Programmer un achat' : 'Commande client'}</Text>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Input label="Marque PC *" value={form.marque} onChangeText={(v) => setForm({ ...form, marque: v })} placeholder="Ex: HP, Lenovo, Dell" error={errors.marque} />
              <Input label="Caractéristiques" value={form.caracteristiques} onChangeText={(v) => setForm({ ...form, caracteristiques: v })} placeholder="Ex: i7, 16Go, 512Go SSD" multiline />
              <View style={styles.row}>
                <View style={{ flex: 1, minWidth: 0 }}><Input label="Quantité *" value={form.quantite} onChangeText={(v) => setForm({ ...form, quantite: v })} keyboardType="numeric" placeholder="1" error={errors.quantite} /></View>
                <View style={{ width: spacing.md }} />
              <View style={{ flex: 1, minWidth: 0 }}><Input label={`Prix estimé (${settings.monnaie})`} value={form.prixEstime} onChangeText={(v) => setForm({ ...form, prixEstime: v })} keyboardType="numeric" placeholder="0" error={errors.prixEstime} /></View>
              </View>
              {orderType === 'commande' && <Input label="Client *" value={form.client} onChangeText={(v) => setForm({ ...form, client: v })} placeholder="Nom du client" error={errors.client} />}
              <Input label="Date prévue *" value={form.datePrevue} onChangeText={(v) => setForm({ ...form, datePrevue: v })} placeholder="AAAA-MM-JJ" error={errors.datePrevue} />
              {errors.form ? <Text style={styles.screenError}>{errors.form}</Text> : null}
              <View style={styles.modalActions}>
                <View style={{ flex: 1 }}><Button title="Annuler" variant="outline" disabled={saving} onPress={() => setModalVisible(false)} /></View>
                <View style={{ flex: 1 }}><Button title="Planifier" loading={saving} disabled={saving} onPress={handleSave} /></View>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  ordersIntro: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xs },
  ordersSub: { fontSize: 13, color: theme.textMuted, fontWeight: '500', lineHeight: 19 },
  topActions: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md },
  list: { paddingHorizontal: spacing.md, paddingBottom: 40 },
  card: { backgroundColor: theme.surface, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder, ...shadow.soft },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill },
  pillBuy: { backgroundColor: theme.primarySoft },
  pillSell: { backgroundColor: theme.infoSoft },
  pillText: { fontSize: 12, fontWeight: '800' },
  date: { fontSize: 12, color: theme.textMuted, fontWeight: '600' },
  marque: { fontSize: 15, fontWeight: '800', color: theme.text },
  specs: { fontSize: 13, color: theme.textSecondary, marginTop: 2 },
  client: { fontSize: 13, fontWeight: '700', color: theme.primary, marginTop: 2 },
  price: { fontSize: 13, fontWeight: '700', color: theme.textMuted, marginTop: 4 },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.sm, alignItems: 'center' },
  btnDone: { backgroundColor: theme.primaryDark, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill, minHeight: 44, justifyContent: 'center', alignItems: 'center', flexDirection: 'row' },
  btnDoneText: { color: theme.white, fontWeight: '800', fontSize: 12 },
  btnDel: { paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  btnDelText: { color: theme.danger, fontWeight: '700', fontSize: 12 },
  done: { color: theme.primary, fontWeight: '800', fontSize: 12 },
  overlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' },
  modal: { backgroundColor: theme.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg, maxHeight: '88%' },
  modalTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: spacing.md, color: theme.text },
  screenError: { color: theme.danger, fontSize: 13, fontWeight: '600', marginHorizontal: spacing.md, marginBottom: spacing.sm },
  row: { flexDirection: 'row' },
  modalActions: { flexDirection: 'row', marginHorizontal: spacing.sm, marginTop: spacing.md },
});
