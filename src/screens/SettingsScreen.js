import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { spacing, radius } from '../theme/spacing';
import { SettingsRow } from '../components/SettingsRow';
import { Button } from '../components/Button';
import { getAdminUsername } from '../services/auth';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


const SECTIONS = [
  { route: 'AccountSecurity', icon: 'person-circle-outline', title: 'Compte & sécurité', subtitle: 'Identifiant, mot de passe' },
  { route: 'DisplayLanguage', icon: 'language-outline', title: 'Langue & affichage', subtitle: 'Français, FCFA, format date' },
  { route: 'Notifications', icon: 'notifications-outline', title: 'Notifications', subtitle: 'Alertes push stock & récap' },
  { route: 'StockInventory', icon: 'cube-outline', title: 'Stock & inventaire', subtitle: 'Seuil défaut, catégories, unités' },
  { route: 'AlertSettings', icon: 'warning-outline', title: 'Alertes de stock', subtitle: 'Activation et seuils par produit' },
  { route: 'ScanDevice', icon: 'camera-outline', title: 'Scanner & retours', subtitle: 'Son et vibration au scan' },
  { route: 'DataSync', icon: 'cloud-outline', title: 'Données & sauvegarde', subtitle: 'Comptes, réinitialisation' },
  { route: 'ImportExport', icon: 'swap-horizontal-outline', title: 'Import / Export', subtitle: 'Fichiers CSV produits & mouvements' },
  { route: 'HelpSupport', icon: 'help-circle-outline', title: 'Aide & support', subtitle: 'Guide, FAQ, contact' },
  { route: 'AboutLegal', icon: 'information-circle-outline', title: 'À propos & légal', subtitle: 'Version, CGU, confidentialité' },
];

export const SettingsScreen = ({ navigation, onLogout = () => {} }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [username, setUsername] = useState('');

  useFocusEffect(useCallback(() => {
    getAdminUsername().then((u) => u && setUsername(u));
  }, []));

  const handleLogout = () => {
    Alert.alert('Déconnexion', 'Voulez-vous vraiment vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: onLogout },
    ]);
  };

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={SECTIONS}
      keyExtractor={(item) => item.route}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{(username || 'A').charAt(0).toUpperCase()}</Text></View>
          <View>
            <Text style={styles.hello}>{username || '…'}</Text>
            <Text style={styles.sub}>Boutique unique, français, FCFA</Text>
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <SettingsRow icon={item.icon} title={item.title} subtitle={item.subtitle} onPress={() => navigation.navigate(item.route)} />
        </View>
      )}
      ListFooterComponent={
        <View style={[styles.card, styles.sessionCard]}>
          <Text style={styles.sessionTitle}>Session</Text>
          <Text style={styles.sessionSub}>Connecté en tant que {username || 'Admin'}</Text>
          <Button title="Se déconnecter" variant="danger" onPress={handleLogout} />
        </View>
      }
    />
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.sm, marginBottom: spacing.md },
  avatar: { width: 40, height: 40, borderRadius: radius.md, backgroundColor: theme.primaryDark, alignItems: 'center', justifyContent: 'center', marginRight: spacing.sm },
  avatarText: { color: theme.white, fontSize: 20, fontWeight: '800' },
  hello: { fontSize: 17, fontWeight: '800', color: theme.text },
  sub: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 1 },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.cardBorder, overflow: 'hidden', marginBottom: spacing.sm },
  sessionCard: { padding: spacing.md, marginTop: spacing.sm },
  sessionTitle: { fontSize: 15, fontWeight: '800', color: theme.text },
  sessionSub: { fontSize: 12, color: theme.textMuted, fontWeight: '500', marginTop: 2, marginBottom: spacing.md },
});
