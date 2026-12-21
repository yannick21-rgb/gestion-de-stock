import React from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable } from 'react-native';
import { spacing } from '../../theme/spacing';
import { useSettings } from '../../context/SettingsContext';
import { SettingsGroup } from '../../components/SettingsRow';
import { Icon } from '../../components/Icon';
import { useTheme } from '../../theme/ThemeContext';
import useThemedStyles from '../../hooks/useThemedStyles';


const Option = ({ selected, label, hint, onPress }) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.opt, pressed && styles.pressed]}>
      <View style={styles.optTexts}>
        <Text style={styles.optLabel}>{label}</Text>
        {hint ? <Text style={styles.optHint}>{hint}</Text> : null}
      </View>
      {selected ? <Icon name="tick-circle" style="linear" size={22} color={colors.primary} /> : <Icon name="checkbox-empty" style="linear" size={22} color={colors.textLight} />}
    </Pressable>
  );
};

export const DisplayLanguageScreen = () => {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { settings, update, ready } = useSettings();

  const patch = async (p) => { await update(p); };

  if (!ready) return null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <SettingsGroup label="Langue">
        <Option selected={true} label="Français" hint="Langue unique" onPress={() => {}} />
      </SettingsGroup>
      <SettingsGroup label="Monnaie">
        <Option selected={true} label="FCFA" hint="Monnaie unique" onPress={() => {}} />
      </SettingsGroup>
      <SettingsGroup label="Format de date">
        <Option selected={settings.formatDate === 'FR'} label="JJ/MM/AAAA HH:mm" hint="Format français" onPress={() => patch({ formatDate: 'FR' })} />
        <Option selected={settings.formatDate === 'ISO'} label="AAAA-MM-JJ" hint="Format international" onPress={() => patch({ formatDate: 'ISO' })} />
      </SettingsGroup>
      <SettingsGroup label="Taille du texte">
        {[
          { id: 'petit', label: 'Petit' },
          { id: 'normal', label: 'Normal' },
          { id: 'grand', label: 'Grand' },
        ].map((t) => (
          <Option key={t.id} selected={settings.tailleTexte === t.id} label={t.label} onPress={() => patch({ tailleTexte: t.id })} />
        ))}
      </SettingsGroup>
      <SettingsGroup label="Apparence">
        <Option selected={settings.theme === 'system'} label="Système" hint="Suit le thème de l'appareil" onPress={() => patch({ theme: 'system' })} />
        <Option selected={settings.theme === 'light'} label="Clair" onPress={() => patch({ theme: 'light' })} />
        <Option selected={settings.theme === 'dark'} label="Sombre" onPress={() => patch({ theme: 'dark' })} />
      </SettingsGroup>
    </ScrollView>
  );
};

const createStyles = (theme) => ({
  container: { flex: 1, backgroundColor: theme.background },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  opt: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingVertical: 10, paddingHorizontal: spacing.md, borderBottomWidth: 1, borderBottomColor: theme.borderLight },
  pressed: { opacity: 0.6 },
  optTexts: { flex: 1, minWidth: 0 },
  optLabel: { fontSize: 15, fontWeight: '700', color: theme.text },
  optHint: { fontSize: 12, color: theme.textMuted, marginTop: 1 },
  note: { fontSize: 12, color: theme.textMuted, marginTop: spacing.md, textAlign: 'center' },
});
