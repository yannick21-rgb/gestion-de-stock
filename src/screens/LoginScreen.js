import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const LoginScreen = ({ onLogin }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs');
      return;
    }
    setLoading(true);
    setError('');
    const result = await onLogin(username.trim(), password);
    setLoading(false);
    if (!result?.success) {
      setError(result?.message || 'Connexion impossible');
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Text style={styles.kicker}>Registre boutique</Text>
          <Text style={styles.heroTitle}>Ce qu'il reste,{'\n'}ce qu'il faut commander.</Text>
          <Text style={styles.heroSubtitle}>PC, quantités et prix suivis au même endroit pour éviter la rupture.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Ouvrir le registre</Text>
          <Text style={styles.cardSubtitle}>Connectez-vous pour accéder au stock partagé de la boutique</Text>

          <Input label="Identifiant ou e-mail" value={username} onChangeText={setUsername} placeholder="ex: gerant" autoCapitalize="none" autoCorrect={false} error={error && !username.trim() ? error : ''} />
          <Input label="Mot de passe" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry error={error} />
          <View style={{ marginTop: spacing.sm }}>
            <Button title="Voir mon stock" onPress={handleLogin} loading={loading} size="lg" />
          </View>

          <View style={styles.hintBox}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hintLabel}>Base partagée sécurisée</Text>
              <Text style={styles.hintValue}>Compte créé par le gérant</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const createStyles = (theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  hero: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.xs,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.secondary,
    marginBottom: spacing.sm,
  },
  heroTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: theme.text,
    lineHeight: 34,
    letterSpacing: -0.8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: theme.textSecondary,
    lineHeight: 21,
    marginTop: spacing.sm,
    fontWeight: '500',
    maxWidth: 320,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    backgroundColor: theme.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: theme.cardBorder,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
    letterSpacing: -0.3,
  },
  cardSubtitle: {
    fontSize: 13,
    color: theme.textMuted,
    fontWeight: '500',
    marginTop: 4,
    marginBottom: spacing.md,
  },
  hintBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.primaryMuted || theme.primarySoft,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.md,
  },
  hintLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.textSecondary,
  },
  hintValue: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.text,
  },
  hintAction: {
    fontSize: 12,
    fontWeight: '800',
    color: theme.primary,
    backgroundColor: theme.surface,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.sm,
    overflow: 'hidden',
  },
  });
