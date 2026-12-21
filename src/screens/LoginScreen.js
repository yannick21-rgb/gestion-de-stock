import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Pressable } from 'react-native';
import { spacing, radius } from '../theme/spacing';
import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { login, setupAdminAccount } from '../services/auth';
import { useTheme } from '../theme/ThemeContext';
import useThemedStyles from '../hooks/useThemedStyles';


export const LoginScreen = ({ onLogin }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (mounted) await setupAdminAccount();
      } catch {
        if (mounted) setError("Échec d'initialisation, réessayez");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs');
      return;
    }
    setLoading(true);
    setError('');
    const result = await login(username.trim(), password);
    setLoading(false);
    if (result.success) {
      onLogin();
    } else {
      setError(result.message);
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
          <Text style={styles.cardSubtitle}>Identifiez-vous pour voir le stock</Text>

          <Input label="Identifiant" value={username} onChangeText={setUsername} placeholder="ex: admin" error={error && !username.trim() ? error : ''} />
          <Input label="Mot de passe" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry error={error} />
          <View style={{ marginTop: spacing.sm }}>
            <Button title="Voir mon stock" onPress={handleLogin} loading={loading} size="lg" />
          </View>

          <Pressable
            onPress={() => { setUsername('admin'); setPassword('admin123'); setError(''); }}
            style={styles.hintBox}
            accessibilityRole="button"
            accessibilityLabel="Remplir les identifiants de démonstration"
          >
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.hintLabel}>Compte démo, toucher pour remplir</Text>
              <Text style={styles.hintValue}>admin / admin123</Text>
            </View>
            <Text style={styles.hintAction}>Remplir</Text>
          </Pressable>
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
