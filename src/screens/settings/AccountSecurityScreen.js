import React, { useState, useEffect } from 'react';
import { ScrollView, View, Text, StyleSheet, Alert, Platform } from 'react-native';
import { spacing, radius } from '../../theme/spacing';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { changePassword, changeUsername, getAdminUsername } from '../../services/auth';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


export const AccountSecurityScreen = ({ onLogout = () => {} }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { refreshProfile } = useAuth();
  const [username, setUsername] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [usernamePassword, setUsernamePassword] = useState('');
  const [usernameMsg, setUsernameMsg] = useState(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState(null);

  useEffect(() => { getAdminUsername().then((u) => u && setUsername(u)); }, []);

  const handleChangeUsername = async () => {
    setUsernameMsg(null);
    if (!newUsername.trim()) { setUsernameMsg({ type: 'error', text: 'Veuillez saisir un nouvel identifiant' }); return; }
    if (!usernamePassword) { setUsernameMsg({ type: 'error', text: 'Veuillez saisir votre mot de passe actuel' }); return; }
    const result = await changeUsername(usernamePassword, newUsername);
    if (result.success) {
      setUsernameMsg({ type: 'success', text: 'Identifiant mis à jour' });
      setUsername(newUsername.trim());
      setNewUsername('');
      setUsernamePassword('');
      refreshProfile();
    } else {
      setUsernameMsg({ type: 'error', text: result.message });
    }
  };

  const handleChangePassword = async () => {
    setPasswordMsg(null);
    if (!currentPassword || !newPassword || !confirmPassword) { setPasswordMsg({ type: 'error', text: 'Veuillez remplir tous les champs' }); return; }
    if (newPassword !== confirmPassword) { setPasswordMsg({ type: 'error', text: 'Les nouveaux mots de passe ne correspondent pas' }); return; }
    const result = await changePassword(currentPassword, newPassword);
    if (result.success) {
      setPasswordMsg({ type: 'success', text: 'Mot de passe mis à jour' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setPasswordMsg({ type: 'error', text: result.message });
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web' && typeof globalThis.confirm === 'function') {
      if (globalThis.confirm('Déconnexion\n\nVoulez-vous vraiment vous déconnecter ?')) onLogout();
      return;
    }
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: onLogout },
    ]);
  };

  const renderMsg = (msg) => msg ? (
    <Text style={[styles.msg, msg.type === 'error' ? styles.msgError : styles.msgSuccess]}>{msg.text}</Text>
  ) : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Identifiant</Text>
        <Text style={styles.cardSub}>Actuel : <Text style={styles.bold}>{username || '…'}</Text></Text>
        <Input label="Nouvel identifiant" value={newUsername} onChangeText={setNewUsername} placeholder="ex: admin" />
        <Input label="Mot de passe actuel" value={usernamePassword} onChangeText={setUsernamePassword} placeholder="••••••••" secureTextEntry />
        <Button title="Modifier l'identifiant" variant="ghost" onPress={handleChangeUsername} />
        {renderMsg(usernameMsg)}
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Mot de passe</Text>
        <Text style={styles.cardSub}>Modifiez votre mot de passe de connexion</Text>
        <Input label="Mot de passe actuel" value={currentPassword} onChangeText={setCurrentPassword} placeholder="••••••••" secureTextEntry />
        <Input label="Nouveau mot de passe" value={newPassword} onChangeText={setNewPassword} placeholder="••••••••" secureTextEntry />
        <Input label="Confirmer le nouveau mot de passe" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="••••••••" secureTextEntry />
        <Button title="Mettre à jour le mot de passe" variant="ghost" onPress={handleChangePassword} />
        {renderMsg(passwordMsg)}
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Session</Text>
        <Text style={styles.cardSub}>Ferme votre session et revient à l'écran de connexion</Text>
        <Button title="Se déconnecter" variant="danger" onPress={handleLogout} />
      </View>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm, borderWidth: 1, borderColor: theme.cardBorder },
  cardTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  cardSub: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 2, marginBottom: spacing.md },
  bold: { fontWeight: '800', color: theme.text },
  msg: { fontSize: 13, fontWeight: '600', marginTop: spacing.sm },
  msgError: { color: theme.danger },
  msgSuccess: { color: theme.success },
});
