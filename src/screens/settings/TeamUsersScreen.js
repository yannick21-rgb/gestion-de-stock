import React, { useState, useCallback } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Pressable, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../../theme/spacing';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';
import {
  listUsers,
  createUser,
  setUserRole,
  resetUserPassword,
  deleteUser,
} from '../../services/users';

const USERNAME_PATTERN = /^[a-z0-9._-]{2,32}$/;

const confirmAction = (title, message, confirmLabel, onConfirm) => {
  if (Platform.OS === 'web' && typeof globalThis.confirm === 'function') {
    if (globalThis.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
};

export const TeamUsersScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { isGerant, user: currentUser, refreshProfile } = useAuth();

  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [newRole, setNewRole] = useState('employe');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  const [resetTarget, setResetTarget] = useState(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    if (!isGerant) {
      setLoadingUsers(false);
      setUsers([]);
      return;
    }
    setLoadingUsers(true);
    setLoadError('');
    const result = await listUsers();
    setLoadingUsers(false);
    if (!result.success) {
      setLoadError(result.message || 'Impossible de charger l’équipe.');
      return;
    }
    setUsers(result.users || []);
  }, [isGerant]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const handleCreate = async () => {
    if (creating) return;
    setFormError('');
    setNotice('');
    const cleanUsername = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setFormError('Identifiant invalide (2 à 32 caractères : lettres, chiffres, . _ -)');
      return;
    }
    if (password.length < 6) {
      setFormError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Les mots de passe ne correspondent pas');
      return;
    }
    setCreating(true);
    const result = await createUser({ username: cleanUsername, password, role: newRole });
    setCreating(false);
    if (!result.success) {
      setFormError(result.message || 'Création impossible.');
      return;
    }
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setNewRole('employe');
    setNotice(`Compte « ${cleanUsername} » créé (${result.user?.role === 'gerant' ? 'gérant' : 'employé'}).`);
    await load();
  };

  const handleToggleRole = (target) => {
    if (busyId) return;
    const nextRole = target.role === 'gerant' ? 'employe' : 'gerant';
    const nextLabel = nextRole === 'gerant' ? 'gérant' : 'employé';
    confirmAction(
      'Changer le rôle',
      `Passer « ${target.username} » en ${nextLabel} ?`,
      'Changer le rôle',
      async () => {
        setBusyId(target.id);
        setActionError('');
        setNotice('');
        const result = await setUserRole(target.id, nextRole);
        setBusyId(null);
        if (!result.success) {
          setActionError(result.message || 'Modification impossible.');
          return;
        }
        setNotice(`« ${target.username} » est maintenant ${nextLabel}.`);
        await load();
        if (currentUser?.id === target.id) refreshProfile();
      }
    );
  };

  const handleDelete = (target) => {
    if (busyId) return;
    confirmAction(
      'Supprimer le compte',
      `Le compte « ${target.username} » sera définitivement supprimé. Continuer ?`,
      'Supprimer',
      async () => {
        setBusyId(target.id);
        setActionError('');
        setNotice('');
        const result = await deleteUser(target.id);
        setBusyId(null);
        if (!result.success) {
          setActionError(result.message || 'Suppression impossible.');
          return;
        }
        setNotice(`Compte « ${target.username} » supprimé.`);
        await load();
      }
    );
  };

  const openResetModal = (target) => {
    setResetTarget(target);
    setResetPassword('');
    setResetConfirm('');
    setResetError('');
  };

  const handleResetPassword = async () => {
    if (!resetTarget || resetting) return;
    setResetError('');
    if (resetPassword.length < 6) {
      setResetError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    if (resetPassword !== resetConfirm) {
      setResetError('Les mots de passe ne correspondent pas');
      return;
    }
    setResetting(true);
    const result = await resetUserPassword(resetTarget.id, resetPassword);
    setResetting(false);
    if (!result.success) {
      setResetError(result.message || 'Modification impossible.');
      return;
    }
    setNotice(`Mot de passe de « ${resetTarget.username} » mis à jour.`);
    setResetTarget(null);
    setResetPassword('');
    setResetConfirm('');
  };

  if (!isGerant) {
    return (
      <View style={styles.container}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Réservé au gérant</Text>
          <Text style={styles.cardSub}>Seul le gérant peut gérer les comptes de l’équipe.</Text>
        </View>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Rôles et permissions</Text>
          <Text style={styles.cardSub}>
            Les employés gèrent le stock, les mouvements et les commandes. Le gérant gère aussi les comptes, les suppressions et la réinitialisation des données.
          </Text>
        </View>

        {notice ? (
          <View style={styles.noticeBox}>
            <Icon name="tick-circle" style="linear" size={16} color={colors.success} />
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
        {actionError ? <Text style={styles.errorBanner}>{actionError}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ajouter un membre</Text>
          <Text style={styles.cardSub}>Le membre se connectera avec son identifiant et son mot de passe.</Text>
          <Input
            label="Identifiant *"
            value={username}
            onChangeText={setUsername}
            placeholder="ex: vendeur1"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Mot de passe *"
            value={password}
            onChangeText={setPassword}
            placeholder="6 caractères minimum"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Input
            label="Confirmer le mot de passe *"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            placeholder="••••••••"
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Text style={styles.label}>Rôle</Text>
          <View style={styles.roleRow}>
            <Pressable
              style={[styles.roleOption, newRole === 'employe' && styles.roleOptionActive]}
              onPress={() => setNewRole('employe')}
              accessibilityRole="button"
              accessibilityLabel="Rôle employé"
              accessibilityState={{ selected: newRole === 'employe' }}
            >
              <Text style={[styles.roleOptionTitle, newRole === 'employe' && styles.roleOptionTitleActive]}>Employé</Text>
              <Text style={styles.roleOptionSub}>Stock, mouvements, commandes</Text>
            </Pressable>
            <Pressable
              style={[styles.roleOption, newRole === 'gerant' && styles.roleOptionActive]}
              onPress={() => setNewRole('gerant')}
              accessibilityRole="button"
              accessibilityLabel="Rôle gérant"
              accessibilityState={{ selected: newRole === 'gerant' }}
            >
              <Text style={[styles.roleOptionTitle, newRole === 'gerant' && styles.roleOptionTitleActive]}>Gérant</Text>
              <Text style={styles.roleOptionSub}>Tous les droits</Text>
            </Pressable>
          </View>
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          <Button title="Créer le compte" onPress={handleCreate} loading={creating} disabled={creating} />
        </View>

        <View style={styles.card}>
          <View style={styles.teamHeader}>
            <Text style={styles.cardTitle}>Équipe ({users.length})</Text>
            <Pressable onPress={load} hitSlop={10} accessibilityRole="button" accessibilityLabel="Actualiser l’équipe">
              <Icon name="arrow-rotate-right" style="linear" size={18} color={colors.textMuted} />
            </Pressable>
          </View>

          {loadingUsers ? (
            <Text style={styles.cardSub}>Chargement de l’équipe…</Text>
          ) : loadError ? (
            <View>
              <Text style={styles.formError}>{loadError}</Text>
              <Button title="Réessayer" variant="outline" onPress={load} />
            </View>
          ) : users.length === 0 ? (
            <Text style={styles.cardSub}>Aucun membre pour le moment.</Text>
          ) : (
            users.map((item) => {
              const isSelf = currentUser?.id === item.id;
              const isItemGerant = item.role === 'gerant';
              const busy = busyId === item.id;
              return (
                <View key={item.id} style={styles.userRow}>
                  <View style={styles.userTop}>
                    <View style={[styles.avatar, isItemGerant ? styles.avatarGerant : styles.avatarEmploye]}>
                      <Text style={[styles.avatarText, isItemGerant ? styles.avatarTextGerant : styles.avatarTextEmploye]}>
                        {(item.username || '?').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={styles.userNameRow}>
                        <Text style={styles.userName} numberOfLines={1}>{item.username}</Text>
                        {isSelf ? <Text style={styles.selfTag}>vous</Text> : null}
                      </View>
                      <Text style={styles.userEmail} numberOfLines={1}>{item.email || '—'}</Text>
                    </View>
                    <View style={[styles.roleBadge, isItemGerant ? styles.roleBadgeGerant : styles.roleBadgeEmploye]}>
                      <Text style={[styles.roleBadgeText, isItemGerant ? styles.roleBadgeTextGerant : styles.roleBadgeTextEmploye]}>
                        {isItemGerant ? 'Gérant' : 'Employé'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.userActions}>
                    {!isSelf ? (
                      <View style={styles.actionRow}>
                        <View style={styles.actionCell}>
                          <Button
                            title={isItemGerant ? 'Passer employé' : 'Passer gérant'}
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onPress={() => handleToggleRole(item)}
                          />
                        </View>
                        <View style={styles.actionCell}>
                          <Button
                            title="Mot de passe"
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onPress={() => openResetModal(item)}
                          />
                        </View>
                      </View>
                    ) : null}
                    {!isSelf ? (
                      <Button
                        title="Supprimer le compte"
                        variant="danger"
                        size="sm"
                        disabled={busy}
                        onPress={() => handleDelete(item)}
                      />
                    ) : (
                      <Text style={styles.selfHint}>Votre compte ne peut pas être modifié ici.</Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>

      <Modal visible={!!resetTarget} animationType="slide" transparent onRequestClose={() => !resetting && setResetTarget(null)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalContent}>
            <View style={styles.modalHandle} />
            <Text style={styles.cardTitle}>Nouveau mot de passe</Text>
            <Text style={styles.cardSub}>Compte : {resetTarget?.username}</Text>
            <Input
              label="Nouveau mot de passe *"
              value={resetPassword}
              onChangeText={setResetPassword}
              placeholder="6 caractères minimum"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Input
              label="Confirmer le mot de passe *"
              value={resetConfirm}
              onChangeText={setResetConfirm}
              placeholder="••••••••"
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            {resetError ? <Text style={styles.formError}>{resetError}</Text> : null}
            <View style={styles.modalActions}>
              <View style={styles.actionCell}>
                <Button title="Annuler" variant="outline" disabled={resetting} onPress={() => setResetTarget(null)} />
              </View>
              <View style={styles.actionCell}>
                <Button title="Valider" onPress={handleResetPassword} loading={resetting} disabled={resetting} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  cardSub: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 2, marginBottom: spacing.md, lineHeight: 17 },
  label: { fontSize: 13, fontWeight: '700', color: theme.textSecondary, marginBottom: 6 },
  roleRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  roleOption: { flex: 1, minWidth: 0, borderWidth: 1.5, borderColor: theme.border, borderRadius: radius.md, padding: spacing.sm, backgroundColor: theme.surface },
  roleOptionActive: { borderColor: theme.primary, backgroundColor: theme.primarySoft },
  roleOptionTitle: { fontSize: 14, fontWeight: '800', color: theme.text },
  roleOptionTitleActive: { color: theme.primary },
  roleOptionSub: { fontSize: 11, color: theme.textMuted, marginTop: 2, fontWeight: '500' },
  formError: { color: theme.danger, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  noticeBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, padding: spacing.sm, marginBottom: spacing.sm },
  noticeText: { flex: 1, minWidth: 0, marginLeft: spacing.sm, fontSize: 13, fontWeight: '600', color: theme.text },
  errorBanner: { color: theme.danger, fontSize: 13, fontWeight: '700', backgroundColor: theme.dangerSoft, borderRadius: radius.md, padding: spacing.sm, marginBottom: spacing.sm },
  teamHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  userRow: { borderTopWidth: 1, borderTopColor: theme.borderLight, paddingTop: spacing.md, marginTop: spacing.sm },
  userTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 38, height: 38, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  avatarGerant: { backgroundColor: theme.primaryDark || theme.primary },
  avatarEmploye: { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.cardBorder },
  avatarText: { fontSize: 16, fontWeight: '800' },
  avatarTextGerant: { color: theme.white },
  avatarTextEmploye: { color: theme.textSecondary },
  userNameRow: { flexDirection: 'row', alignItems: 'center' },
  userName: { fontSize: 15, fontWeight: '800', color: theme.text, flexShrink: 1 },
  selfTag: { fontSize: 10, fontWeight: '800', color: theme.primary, backgroundColor: theme.primarySoft, borderRadius: radius.pill, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 6, overflow: 'hidden' },
  userEmail: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  roleBadge: { marginLeft: spacing.sm, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  roleBadgeGerant: { backgroundColor: theme.primarySoft },
  roleBadgeEmploye: { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.cardBorder },
  roleBadgeText: { fontSize: 11, fontWeight: '800' },
  roleBadgeTextGerant: { color: theme.primary },
  roleBadgeTextEmploye: { color: theme.textMuted },
  userActions: { marginTop: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  actionCell: { flex: 1, minWidth: 0 },
  selfHint: { fontSize: 12, color: theme.textMuted, fontStyle: 'italic' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  modalContent: { backgroundColor: theme.surface, borderTopLeftRadius: radius.lg || radius.md, borderTopRightRadius: radius.lg || radius.md, padding: spacing.md, paddingBottom: spacing.xl },
  modalHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: theme.border, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
